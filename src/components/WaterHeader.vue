<script setup>
import WaterLogin from './WaterLogin.vue';
import WaterSetting from './WaterSetting.vue';
import WaterInfo from './WaterInfo.vue';
import ProBadge from './ProBadge.vue';
import { useAuthStore } from '../stores/auth.js';

defineEmits(['session-changed']);
const auth = useAuthStore();
</script>

<template>
  <header class="water-header">
    <router-link to="/" class="logo" aria-label="見字飲水主頁">
      <span class="logo-avatar"><i class="mdi mdi-cup-water" aria-hidden="true" /></span>
    </router-link>

    <div class="title">
      <router-link to="/">見字飲水</router-link>
      <span v-if="auth.isLoggedIn" class="who">
        嗨，{{ auth.nickname }}
        <ProBadge v-if="auth.isPro" small />
      </span>
    </div>

    <div class="header-actions">
      <WaterLogin @session-changed="$emit('session-changed')" />
      <WaterSetting />
      <WaterInfo />
    </div>
  </header>
</template>

<style scoped>
.water-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 64px;
  padding: 8px 16px;
  background: linear-gradient(100deg, #29b6f6, #0288d1 60%, #7c4dff);
  color: #fff;
  box-shadow: 0 4px 18px rgba(2, 136, 209, 0.3);
}
.logo-avatar {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #fff;
  color: #0288d1;
  font-size: 24px;
  box-shadow: 0 4px 12px rgba(1, 40, 70, 0.25);
}
.title { flex: 1; min-width: 0; font-size: 1.25rem; }
.header-actions { display: flex; align-items: center; }
.logo {
  display: inline-flex;
  margin-left: 6px;
  text-decoration: none;
}
.water-header a {
  text-decoration: none;
}
.title a {
  color: #fff;
  text-decoration: none;
  font-weight: 800;
  letter-spacing: 0.04em;
}
.who {
  margin-left: 10px;
  font-size: 0.85rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.92);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
@media (max-width: 560px) {
  .who {
    display: none;
  }
}
</style>
