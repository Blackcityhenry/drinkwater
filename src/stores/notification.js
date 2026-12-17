import { defineStore } from 'pinia';

export const useNotificationStore = defineStore('notification', {
  state: () => ({
    permission: typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  }),
  getters: {
    granted: (state) => state.permission === 'granted',
    supported: (state) => state.permission !== 'unsupported',
  },
  actions: {
    async requestPermission() {
      if (typeof Notification === 'undefined') return 'unsupported';
      try {
        this.permission = await Notification.requestPermission();
      } catch {
        this.permission = Notification.permission;
      }
      return this.permission;
    },
    async notify(title, body) {
      if (this.permission !== 'granted') return false;
      const options = { body, icon: '/fav.png', tag: 'drinkwater-reminder' };
      try {
        // 有 service worker 就用佢出，PWA 安裝版都收到；tag 相同會取代舊通知，唔會疊到成座山。
        const registration = await navigator.serviceWorker?.getRegistration();
        if (registration) {
          await registration.showNotification(title, options);
          return true;
        }
      } catch { /* fall through */ }
      try {
        new Notification(title, options);
        return true;
      } catch {
        return false;
      }
    },
    playSound(file) {
      try {
        const audio = new Audio(`/audio/${file}`);
        audio.play().catch(() => { /* 瀏覽器未俾播（未互動過）就算 */ });
      } catch { /* ignore */ }
    },
  },
});
