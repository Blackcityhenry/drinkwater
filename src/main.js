import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router.js';
import vuetify from './plugins/vuetify.js';
import './style.css';
import '@mdi/font/css/materialdesignicons.css';

createApp(App).use(createPinia()).use(router).use(vuetify).mount('#app');

// PWA：production 先註冊 service worker，離線都開到、通知可以用 SW 出。
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // 註冊唔到都照用，唔好阻住飲水。
    });
  });
}
