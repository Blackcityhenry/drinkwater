import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker, { WaterRoom, verifyJwtToken } from '../worker/src/index.js';

// 用 node:sqlite 扮 Durable Object 嘅 ctx.storage.sql，喺本地驗證 DO 邏輯。
function fakeRoom(sockets = []) {
  const db = new DatabaseSync(':memory:');
  const sql = {
    exec(query, ...params) {
      const stmt = db.prepare(query);
      if (/^\s*(SELECT|WITH)/i.test(query)) return stmt.all(...params);
      // CREATE TABLE 一次過多句：prepare 唔支援，逐句行。
      if (/CREATE TABLE/i.test(query)) {
        db.exec(query);
        return [];
      }
      stmt.run(...params);
      return [];
    },
  };
  const ctx = {
    storage: { sql },
    acceptWebSocket() {},
    getWebSockets: () => sockets,
  };
  return new WaterRoom(ctx, {});
}

function drinkRequest({ userId, nickname, pro, eventId, dateKey }) {
  return new Request('https://api.fighter.hk/drink', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-user-id': userId,
      'x-user-nickname': encodeURIComponent(nickname),
      'x-user-pro': pro ? '1' : '0',
    },
    body: JSON.stringify({ clientEventId: eventId, dateKey, at: new Date().toISOString() }),
  });
}

const today = new Date().toISOString().slice(0, 10);

test('Worker DO：飲水計數、idempotency、排行榜、廣播', async () => {
  const sent = [];
  const room = fakeRoom([{ send: (msg) => sent.push(JSON.parse(msg)) }]);

  let res = await room.fetch(drinkRequest({
    userId: 'u1', nickname: '水怪', pro: true, eventId: 'e1', dateKey: today,
  }));
  assert.deepEqual(await res.json(), { dateKey: today, cups: 1, duplicate: false });

  // 同一個 clientEventId 重試：唔重複計
  res = await room.fetch(drinkRequest({
    userId: 'u1', nickname: '水怪', pro: true, eventId: 'e1', dateKey: today,
  }));
  assert.deepEqual(await res.json(), { dateKey: today, cups: 1, duplicate: true });

  await room.fetch(drinkRequest({
    userId: 'u1', nickname: '水怪', pro: true, eventId: 'e2', dateKey: today,
  }));
  await room.fetch(drinkRequest({
    userId: 'u2', nickname: '仙人掌', pro: false, eventId: 'e3', dateKey: today,
  }));

  res = await room.fetch(new Request(
    `https://api.fighter.hk/today?date=${today}`,
    { headers: { 'x-user-id': 'u1' } },
  ));
  assert.deepEqual(await res.json(), { dateKey: today, cups: 2 });

  res = await room.fetch(new Request(
    `https://api.fighter.hk/leaderboard?period=today&date=${today}`,
  ));
  const board = await res.json();
  assert.equal(board.entries.length, 2);
  assert.deepEqual(board.entries[0], { userId: 'u1', nickname: '水怪', pro: true, cups: 2 });
  assert.deepEqual(board.entries[1], { userId: 'u2', nickname: '仙人掌', pro: false, cups: 1 });

  // 廣播收到 cup + leaderboard
  assert.ok(sent.some((m) => m.type === 'cup' && m.userId === 'u1' && m.cups === 2));
  assert.ok(sent.some((m) => m.type === 'leaderboard' && m.period === 'today'));
});

test('Worker DO：壞輸入回 400，唔會亂計', async () => {
  const room = fakeRoom();
  const res = await room.fetch(drinkRequest({
    userId: 'u1', nickname: '水怪', pro: false, eventId: '', dateKey: today,
  }));
  assert.equal(res.status, 400);
  const res2 = await room.fetch(drinkRequest({
    userId: 'u1', nickname: '水怪', pro: false, eventId: 'e9', dateKey: '2020-01-01',
  }));
  assert.equal(res2.status, 400);
});

async function signHs256(payload, secret) {
  const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const input = `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc(payload)}`;
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(input));
  return `${input}.${Buffer.from(sig).toString('base64url')}`;
}

test('JWT HS256 驗證：啱 secret 過、錯 secret / 過期 / 未設定都唔過', async () => {
  const env = { FIGHTER_AUTH_JWT_SECRET: 'test-secret' };
  const token = await signHs256(
    { sub: 'u1', nickname: '水怪', pro: true, exp: Math.floor(Date.now() / 1000) + 3600 },
    'test-secret',
  );
  const claims = await verifyJwtToken(token, env);
  assert.equal(claims.sub, 'u1');

  await assert.rejects(verifyJwtToken(token, { FIGHTER_AUTH_JWT_SECRET: 'wrong' }),
    (err) => err.code === 'invalid_token');
  await assert.rejects(verifyJwtToken(token, {}),
    (err) => err.code === 'auth_not_configured' && err.status === 503);

  const expired = await signHs256(
    { sub: 'u1', exp: Math.floor(Date.now() / 1000) - 10 }, 'test-secret',
  );
  await assert.rejects(verifyJwtToken(expired, env), (err) => err.code === 'token_expired');
});

test('Worker 入口：health、未登入 drink 回 401、/water 前綴', async () => {
  const env = {
    FIGHTER_AUTH_JWT_SECRET: 'test-secret',
    WATER_ROOM: {
      idFromName: () => 'global',
      get: () => ({ fetch: async () => new Response('{}', { status: 200 }) }),
    },
  };
  let res = await worker.fetch(new Request('https://api.fighter.hk/water/health'), env);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).authConfigured, true);

  res = await worker.fetch(new Request('https://api.fighter.hk/water/drink', { method: 'POST' }), env);
  assert.equal(res.status, 401);

  res = await worker.fetch(new Request('https://api.fighter.hk/water/nope'), env);
  assert.equal(res.status, 404);
});

test('JWT ES256：經 FIGHTER_AUTH service binding 攞 JWKS 驗證', async () => {
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'],
  );
  const publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  publicJwk.kid = 'test-kid';
  publicJwk.alg = 'ES256';
  publicJwk.use = 'sig';

  const enc = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const input = `${enc({ alg: 'ES256', typ: 'JWT', kid: 'test-kid' })}.${enc({
    sub: 'u9', nickname: '水怪', pro: false, exp: Math.floor(Date.now() / 1000) + 3600,
  })}`;
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, new TextEncoder().encode(input),
  );
  const token = `${input}.${Buffer.from(sig).toString('base64url')}`;

  let fetchedUrl = null;
  const env = {
    FIGHTER_AUTH_JWKS_URL: 'https://fighter-auth.example.test/.well-known/jwks.json',
    FIGHTER_AUTH: {
      fetch: async (url) => {
        fetchedUrl = url;
        return Response.json({ keys: [publicJwk] });
      },
    },
  };
  const claims = await verifyJwtToken(token, env);
  assert.equal(claims.sub, 'u9');
  assert.equal(fetchedUrl, env.FIGHTER_AUTH_JWKS_URL);
});
