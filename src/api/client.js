import axios from 'axios';
import { readString } from '../lib/storage.js';

// API 合約見 docs/API_CONTRACT.md。Base URL 可用 .env 改，唔使改 code。
export const WATER_API_BASE = (import.meta.env.VITE_WATER_API_BASE || 'https://api.fighter.hk/water').replace(/\/$/, '');
export const AUTH_API_BASE = (import.meta.env.VITE_AUTH_API_BASE || 'https://api.fighter.hk/auth').replace(/\/$/, '');

export const TOKEN_KEY = 'fighter-auth-token';
export const USER_KEY = 'fighter-auth-user';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'unknown' } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.offline = status === 0;
  }
}

function makeClient(baseURL) {
  const client = axios.create({ baseURL, timeout: 8000 });
  client.interceptors.request.use((config) => {
    const token = readString(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  client.interceptors.response.use(
    (res) => res.data,
    (error) => {
      if (!error.response) {
        throw new ApiError('連唔到伺服器，可能未部署或者冇網絡', { code: 'network' });
      }
      const data = error.response.data ?? {};
      throw new ApiError(data.message || `伺服器出錯（${error.response.status}）`, {
        status: error.response.status,
        code: data.code || data.error || 'server_error',
      });
    },
  );
  return client;
}

export const waterApi = makeClient(WATER_API_BASE);
export const authApi = makeClient(AUTH_API_BASE);

// ---- 飲水 API（Worker，見 worker/）----
// GET /today?date=YYYY-MM-DD -> { dateKey, cups }
export function fetchToday(dateKey) {
  return waterApi.get('/today', { params: { date: dateKey } });
}

// POST /drink { clientEventId, dateKey, at } -> { dateKey, cups, duplicate }
// clientEventId 做 idempotency key，重試唔會重複計。
export function postDrink(event) {
  return waterApi.post('/drink', {
    clientEventId: event.id,
    dateKey: event.dateKey,
    at: event.at,
  });
}

// GET /leaderboard?period=today|week&date=YYYY-MM-DD
// -> { period, dateKey, entries: [{ userId, nickname, cups, pro }] }
export function fetchLeaderboard(period, dateKey) {
  return waterApi.get('/leaderboard', { params: { period, date: dateKey } });
}

// ---- Fighter Auth 合約（Project 3 實現 server side）----
// POST /anonymous { nickname? } -> { token, user: { id, nickname, pro } }
export function createAnonymousAccount(nickname) {
  return authApi.post('/anonymous', nickname ? { nickname } : {});
}

// GET /me -> { user }
export function fetchMe() {
  return authApi.get('/me');
}

// POST /pairing -> { pairingId, code, expiresAt }（已登入裝置產生，俾新裝置掃）
export function createPairing() {
  return authApi.post('/pairing', {}, { timeout: 20000 });
}

// GET /pairing/:id -> { status: 'pending'|'claimed'|'expired' }
export function fetchPairingStatus(pairingId) {
  return authApi.get(`/pairing/${encodeURIComponent(pairingId)}`);
}

// POST /pairing/claim { code } -> { token, user }
export function claimPairing(code) {
  return authApi.post('/pairing/claim', { code });
}

// POST /passkey/register/options -> WebAuthn creation options（base64url）
export function fetchPasskeyRegisterOptions() {
  return authApi.post('/passkey/register/options', {});
}

// POST /passkey/register/verify { credential } -> { ok }
export function verifyPasskeyRegister(credential) {
  return authApi.post('/passkey/register/verify', { credential });
}

// POST /passkey/login/options -> WebAuthn request options（base64url）
export function fetchPasskeyLoginOptions() {
  return authApi.post('/passkey/login/options', {});
}

// POST /passkey/login/verify { credential } -> { token, user }
export function verifyPasskeyLogin(credential) {
  return authApi.post('/passkey/login/verify', { credential });
}

// POST /logout -> { ok }（server 撤銷 session；失敗都照本地登出）
export function logoutRemote() {
  return authApi.post('/logout', {});
}
