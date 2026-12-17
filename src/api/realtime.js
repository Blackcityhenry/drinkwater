// WebSocket 即時同步 client：連到就即時更新，連唔到就靜靜地退避重連，
// 唔會阻住本地模式。Server 係 worker/ 入面嘅 Durable Object。
import { WATER_API_BASE, TOKEN_KEY } from './client.js';
import { readString } from '../lib/storage.js';

const MIN_DELAY = 1000;
const MAX_DELAY = 30000;

export class WaterRealtime {
  constructor({ onEvent, onStatus } = {}) {
    this.onEvent = onEvent ?? (() => {});
    this.onStatus = onStatus ?? (() => {});
    this.socket = null;
    this.closedByUs = false;
    this.attempt = 0;
    this.reconnectTimer = null;
  }

  url() {
    const base = WATER_API_BASE.replace(/^http/, 'ws');
    const token = readString(TOKEN_KEY);
    const today = new Date();
    const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const params = new URLSearchParams({ date: dateKey });
    if (token) params.set('token', token);
    return `${base}/ws?${params}`;
  }

  connect() {
    this.closedByUs = false;
    if (this.socket && this.socket.readyState <= WebSocket.OPEN) return;
    let socket;
    try {
      socket = new WebSocket(this.url());
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;
    socket.addEventListener('open', () => {
      this.attempt = 0;
      this.onStatus('connected');
    });
    socket.addEventListener('message', (event) => {
      try {
        this.onEvent(JSON.parse(event.data));
      } catch { /* 唔識嘅訊息就唔理 */ }
    });
    socket.addEventListener('close', () => {
      this.onStatus('disconnected');
      if (!this.closedByUs) this.scheduleReconnect();
    });
    socket.addEventListener('error', () => {
      try { socket.close(); } catch { /* ignore */ }
    });
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    const delay = Math.min(MAX_DELAY, MIN_DELAY * 2 ** this.attempt)
      + Math.random() * 500;
    this.attempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  // 登入狀態變咗（token 唔同）就重連，俾 server 認到身份。
  reconnect() {
    this.attempt = 0;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.closedByUs = true;
      try { this.socket.close(); } catch { /* ignore */ }
      this.socket = null;
    }
    this.connect();
  }

  close() {
    this.closedByUs = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    try { this.socket?.close(); } catch { /* ignore */ }
    this.socket = null;
  }
}
