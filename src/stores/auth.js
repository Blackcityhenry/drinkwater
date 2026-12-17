import { defineStore } from 'pinia';
import {
  TOKEN_KEY, USER_KEY,
  createAnonymousAccount, claimPairing, fetchMe, logoutRemote,
  fetchPasskeyRegisterOptions, verifyPasskeyRegister,
  fetchPasskeyLoginOptions, verifyPasskeyLogin,
} from '../api/client.js';
import { readJSON, readString, writeJSON, writeString } from '../lib/storage.js';
import {
  prepareCreationOptions, prepareRequestOptions, serializeCredential,
} from '../lib/webauthn.js';

// Fighter Auth（Project 3）身份。未有 server 嗰陣所有動作會誠實報錯，
// 唔會扮登入成功；本地模式唔受影響。
export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: readString(TOKEN_KEY),
    user: readJSON(USER_KEY, null),
    busy: false,
    lastError: '',
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token && state.user),
    nickname: (state) => state.user?.nickname || '未登入',
    isPro: (state) => Boolean(state.user?.pro),
  },
  actions: {
    setSession({ token, user }) {
      this.token = token;
      this.user = user;
      writeString(TOKEN_KEY, token);
      writeJSON(USER_KEY, user);
    },
    clearSession() {
      this.token = null;
      this.user = null;
      writeString(TOKEN_KEY, null);
      writeString(USER_KEY, null);
    },
    async run(fn) {
      this.busy = true;
      this.lastError = '';
      try {
        return await fn();
      } catch (error) {
        this.lastError = error.message || '出錯喇，再試下';
        throw error;
      } finally {
        this.busy = false;
      }
    },
    // 匿名戶口：唔使用戶名密碼，一㩒就開。之後用 QR pairing 加裝置，
    // 想穩陣啲可以再綁 passkey。
    async loginAnonymous(nickname) {
      return this.run(async () => {
        const data = await createAnonymousAccount(nickname?.trim() || undefined);
        this.setSession({ token: data.token, user: data.user });
        return data.user;
      });
    },
    async claimPairingCode(code) {
      return this.run(async () => {
        const data = await claimPairing(code.trim());
        this.setSession({ token: data.token, user: data.user });
        return data.user;
      });
    },
    async refreshMe() {
      if (!this.token) return null;
      try {
        const data = await fetchMe();
        this.user = data.user;
        writeJSON(USER_KEY, data.user);
        return data.user;
      } catch (error) {
        if (error.status === 401) this.clearSession();
        return null;
      }
    },
    async bindPasskey() {
      return this.run(async () => {
        if (!window.PublicKeyCredential) throw new Error('呢部機／瀏覽器唔支援 Passkey');
        const options = await fetchPasskeyRegisterOptions();
        const credential = await navigator.credentials.create({
          publicKey: prepareCreationOptions(options),
        });
        await verifyPasskeyRegister(serializeCredential(credential));
        return true;
      });
    },
    async loginWithPasskey() {
      return this.run(async () => {
        if (!window.PublicKeyCredential) throw new Error('呢部機／瀏覽器唔支援 Passkey');
        const options = await fetchPasskeyLoginOptions();
        const credential = await navigator.credentials.get({
          publicKey: prepareRequestOptions(options),
        });
        const data = await verifyPasskeyLogin(serializeCredential(credential));
        this.setSession({ token: data.token, user: data.user });
        return data.user;
      });
    },
    async logout() {
      try { await logoutRemote(); } catch { /* server 未有都照本地登出 */ }
      this.clearSession();
    },
  },
});
