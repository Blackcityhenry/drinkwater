// 見字飲水 API：Cloudflare Worker + Durable Object（SQLite + WebSocket hibernation）
// 合約見 docs/API_CONTRACT.md。身份由 Fighter Auth 發 JWT，呢度只驗證唔發 token。
//
// 環境設定（wrangler.jsonc / secret）：
//   FIGHTER_AUTH_JWKS_URL   Fighter Auth 嘅 JWKS endpoint（RS256/ES256）
//   FIGHTER_AUTH_JWT_SECRET 或者共用 HS256 secret（wrangler secret put）
//   FIGHTER_AUTH_ISSUER     可選，驗 iss claim
// 兩樣都未設定嗰陣，需要登入嘅 endpoint 會回 503 auth_not_configured，唔會扮成功。

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders() },
  });
}

function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type',
  };
}

function apiError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

// ---------- JWT 驗證 ----------
function base64urlToBytes(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodeJsonPart(part) {
  return JSON.parse(new TextDecoder().decode(base64urlToBytes(part)));
}

let jwksCache = { url: null, keys: null, fetchedAt: 0 };

async function fetchJwks(env, url) {
  if (jwksCache.url === url && Date.now() - jwksCache.fetchedAt < 10 * 60 * 1000) {
    return jwksCache.keys;
  }
  // 同 account 嘅 Worker 經 workers.dev fetch 會失敗，production 用 service binding；
  // 本地 dev / tests 冇 binding 就 fallback 去全域 fetch。
  let res;
  try {
    res = env?.FIGHTER_AUTH?.fetch
      ? await env.FIGHTER_AUTH.fetch(url)
      : await fetch(url);
  } catch (err) {
    console.error('JWKS fetch failed:', err?.message ?? err);
    throw apiError(503, 'auth_unavailable', '攞唔到 Fighter Auth 公鑰');
  }
  if (!res.ok) {
    console.error('JWKS fetch failed with status:', res.status);
    throw apiError(503, 'auth_unavailable', '攞唔到 Fighter Auth 公鑰');
  }
  const data = await res.json();
  jwksCache = { url, keys: data.keys ?? [], fetchedAt: Date.now() };
  return jwksCache.keys;
}

export async function verifyJwtToken(token, env) {
  if (!token) throw apiError(401, 'unauthorized', '未登入');
  const parts = token.split('.');
  if (parts.length !== 3) throw apiError(401, 'invalid_token', 'Token 格式唔啱');
  const [headerPart, payloadPart, signaturePart] = parts;
  let header;
  let payload;
  try {
    header = decodeJsonPart(headerPart);
    payload = decodeJsonPart(payloadPart);
  } catch {
    throw apiError(401, 'invalid_token', 'Token 解唔到');
  }
  if (payload.exp && payload.exp * 1000 <= Date.now()) {
    throw apiError(401, 'token_expired', '登入過期喇，再登入啦');
  }
  if (env.FIGHTER_AUTH_ISSUER && payload.iss !== env.FIGHTER_AUTH_ISSUER) {
    throw apiError(401, 'invalid_token', 'Token 來源唔啱');
  }
  if (!payload.sub) throw apiError(401, 'invalid_token', 'Token 冇用戶 id');

  const signingInput = new TextEncoder().encode(`${headerPart}.${payloadPart}`);
  const signature = base64urlToBytes(signaturePart);
  let valid = false;

  if (header.alg === 'HS256' && env.FIGHTER_AUTH_JWT_SECRET) {
    const key = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(env.FIGHTER_AUTH_JWT_SECRET),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'],
    );
    valid = await crypto.subtle.verify('HMAC', key, signature, signingInput);
  } else if ((header.alg === 'RS256' || header.alg === 'ES256') && env.FIGHTER_AUTH_JWKS_URL) {
    const keys = await fetchJwks(env, env.FIGHTER_AUTH_JWKS_URL);
    const jwk = keys.find((k) => !header.kid || k.kid === header.kid);
    if (!jwk) throw apiError(401, 'invalid_token', '搵唔到對應公鑰');
    const algorithm = header.alg === 'RS256'
      ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
      : { name: 'ECDSA', namedCurve: 'P-256' };
    const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
    const verifyAlgorithm = header.alg === 'RS256'
      ? 'RSASSA-PKCS1-v1_5'
      : { name: 'ECDSA', hash: 'SHA-256' };
    valid = await crypto.subtle.verify(verifyAlgorithm, key, signature, signingInput);
  } else if (!env.FIGHTER_AUTH_JWT_SECRET && !env.FIGHTER_AUTH_JWKS_URL) {
    throw apiError(503, 'auth_not_configured', '伺服器未設定 Fighter Auth 驗證');
  } else {
    throw apiError(401, 'invalid_token', `唔支援嘅 token 演算法：${header.alg}`);
  }

  if (!valid) throw apiError(401, 'invalid_token', 'Token 簽名唔啱');
  return payload;
}

function bearerToken(request, url) {
  const header = request.headers.get('authorization') || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return url.searchParams.get('token');
}

// ---------- Durable Object：全域飲水房 ----------
export class WaterRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS profiles (
        user_id TEXT PRIMARY KEY,
        nickname TEXT NOT NULL,
        pro INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cups (
        user_id TEXT NOT NULL,
        date_key TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, date_key)
      );
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        date_key TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  cupsFor(userId, dateKey) {
    const rows = [...this.sql.exec(
      'SELECT count FROM cups WHERE user_id = ? AND date_key = ?', userId, dateKey,
    )];
    return rows[0]?.count ?? 0;
  }

  leaderboard(period, dateKey) {
    const keys = [];
    const [y, m, d] = dateKey.split('-').map(Number);
    const days = period === 'week' ? 7 : 1;
    for (let i = 0; i < days; i += 1) {
      const date = new Date(Date.UTC(y, m - 1, d - i));
      keys.push(date.toISOString().slice(0, 10));
    }
    const placeholders = keys.map(() => '?').join(',');
    const rows = [...this.sql.exec(
      `SELECT c.user_id AS userId, p.nickname AS nickname, p.pro AS pro,
              SUM(c.count) AS cups
       FROM cups c JOIN profiles p ON p.user_id = c.user_id
       WHERE c.date_key IN (${placeholders})
       GROUP BY c.user_id
       HAVING cups > 0
       ORDER BY cups DESC, p.nickname ASC
       LIMIT 50`,
      ...keys,
    )];
    return rows.map((row) => ({
      userId: row.userId,
      nickname: row.nickname,
      pro: Boolean(row.pro),
      cups: row.cups,
    }));
  }

  broadcast(message) {
    const payload = JSON.stringify(message);
    for (const socket of this.ctx.getWebSockets()) {
      try { socket.send(payload); } catch { /* 斷咗線嘅 socket 唔理 */ }
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/ws') {
      if (request.headers.get('upgrade') !== 'websocket') {
        return json({ code: 'expected_websocket', message: '要用 WebSocket 連' }, 426);
      }
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      const dateKey = DATE_RE.test(url.searchParams.get('date') || '')
        ? url.searchParams.get('date')
        : new Date().toISOString().slice(0, 10);
      server.send(JSON.stringify({ type: 'hello' }));
      server.send(JSON.stringify({
        type: 'leaderboard', period: 'today', dateKey,
        entries: this.leaderboard('today', dateKey),
      }));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (path === '/leaderboard' && request.method === 'GET') {
      const period = url.searchParams.get('period') === 'week' ? 'week' : 'today';
      const dateKey = DATE_RE.test(url.searchParams.get('date') || '')
        ? url.searchParams.get('date')
        : new Date().toISOString().slice(0, 10);
      return json({ period, dateKey, entries: this.leaderboard(period, dateKey) });
    }

    if (path === '/today' && request.method === 'GET') {
      const userId = request.headers.get('x-user-id');
      const dateKey = DATE_RE.test(url.searchParams.get('date') || '')
        ? url.searchParams.get('date')
        : new Date().toISOString().slice(0, 10);
      return json({ dateKey, cups: this.cupsFor(userId, dateKey) });
    }

    if (path === '/drink' && request.method === 'POST') {
      const userId = request.headers.get('x-user-id');
      let nickname = request.headers.get('x-user-nickname') || '無名水手';
      try { nickname = decodeURIComponent(nickname); } catch { /* keep raw */ }
      nickname = nickname.slice(0, 40);
      const pro = request.headers.get('x-user-pro') === '1' ? 1 : 0;
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ code: 'bad_request', message: 'Body 要係 JSON' }, 400);
      }
      const { clientEventId, dateKey } = body ?? {};
      if (!clientEventId || typeof clientEventId !== 'string' || clientEventId.length > 80) {
        return json({ code: 'bad_request', message: '缺 clientEventId' }, 400);
      }
      if (!DATE_RE.test(dateKey || '')) {
        return json({ code: 'bad_request', message: 'dateKey 格式要 YYYY-MM-DD' }, 400);
      }
      const dayMs = 24 * 60 * 60 * 1000;
      const eventDay = Date.parse(`${dateKey}T12:00:00Z`);
      if (eventDay > Date.now() + dayMs || eventDay < Date.now() - 30 * dayMs) {
        return json({ code: 'bad_request', message: 'dateKey 離今日太遠' }, 400);
      }

      const existing = [...this.sql.exec('SELECT id FROM events WHERE id = ?', clientEventId)];
      if (existing.length > 0) {
        return json({ dateKey, cups: this.cupsFor(userId, dateKey), duplicate: true });
      }

      this.sql.exec(
        `INSERT INTO profiles (user_id, nickname, pro, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET nickname = excluded.nickname,
           pro = excluded.pro, updated_at = excluded.updated_at`,
        userId, nickname, pro, new Date().toISOString(),
      );
      this.sql.exec(
        'INSERT INTO events (id, user_id, date_key, created_at) VALUES (?, ?, ?, ?)',
        clientEventId, userId, dateKey, body.at || new Date().toISOString(),
      );
      this.sql.exec(
        `INSERT INTO cups (user_id, date_key, count) VALUES (?, ?, 1)
         ON CONFLICT(user_id, date_key) DO UPDATE SET count = count + 1`,
        userId, dateKey,
      );
      const cups = this.cupsFor(userId, dateKey);
      this.broadcast({ type: 'cup', userId, nickname, pro: Boolean(pro), dateKey, cups });
      this.broadcast({
        type: 'leaderboard', period: 'today', dateKey,
        entries: this.leaderboard('today', dateKey),
      });
      this.broadcast({
        type: 'leaderboard', period: 'week', dateKey,
        entries: this.leaderboard('week', dateKey),
      });
      return json({ dateKey, cups, duplicate: false });
    }

    return json({ code: 'not_found', message: '冇呢個 endpoint' }, 404);
  }

  webSocketMessage(socket, message) {
    if (message === 'ping') socket.send('pong');
  }

  webSocketClose() { /* hibernation 自己處理 */ }
  webSocketError() { /* 同上 */ }
}

// ---------- Worker 入口 ----------
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // 部署喺 api.fighter.hk/water* 嗰陣剝走 /water 前綴；本地 dev 用根路徑都得。
    const path = url.pathname.replace(/^\/water(?=\/|$)/, '') || '/';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (path === '/health') {
      return json({
        ok: true,
        service: 'drinkwater-api',
        authConfigured: Boolean(env.FIGHTER_AUTH_JWKS_URL || env.FIGHTER_AUTH_JWT_SECRET),
      });
    }
    if (!['/today', '/drink', '/leaderboard', '/ws'].includes(path)) {
      return json({ code: 'not_found', message: '冇呢個 endpoint' }, 404);
    }

    const room = env.WATER_ROOM.get(env.WATER_ROOM.idFromName('global'));
    const forwardUrl = new URL(request.url);
    forwardUrl.pathname = path;
    const headers = new Headers(request.headers);

    // leaderboard 公開；ws 可匿名（淨係收廣播）；today/drink 要登入。
    if (path === '/today' || path === '/drink' || (path === '/ws' && bearerToken(request, url))) {
      try {
        const claims = await verifyJwtToken(bearerToken(request, url), env);
        headers.set('x-user-id', String(claims.sub));
        headers.set('x-user-nickname', encodeURIComponent(claims.nickname || claims.name || '無名水手'));
        headers.set('x-user-pro', claims.pro ? '1' : '0');
      } catch (error) {
        if (path === '/ws') {
          // WS token 有問題就當匿名連，唔好阻住睇排行榜。
        } else {
          return json(
            { code: error.code || 'unauthorized', message: error.message },
            error.status || 401,
          );
        }
      }
    }
    // x-user-nickname 係 encodeURIComponent 過嘅（header 放唔到中文原字），
    // DO 嗰邊 decode 返。
    return room.fetch(new Request(forwardUrl, {
      method: request.method,
      headers,
      body: request.method === 'POST' ? request.body : undefined,
    }));
  },
};
