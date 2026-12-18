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
  <v-app-bar class="water-header" flat>
    <template #prepend>
      <router-link to="/" class="logo" aria-label="見字飲水主頁">
        <v-avatar class="bg-white elevation-4" size="38">
          <v-icon color="primary">mdi-cup-water</v-icon>
        </v-avatar>
      </router-link>
    </template>

    <v-app-bar-title class="title">
      <router-link to="/">見字飲水</router-link>
      <span v-if="auth.isLoggedIn" class="who">
        嗨，{{ auth.nickname }}
        <ProBadge v-if="auth.isPro" small />
      </span>
    </v-app-bar-title>

    <template #append>
      <v-tooltip location="bottom" text="個人頁面">
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            to="/me"
            icon="mdi-chart-box-outline"
            class="text-white"
            aria-label="個人頁面"
          />
        </template>
      </v-tooltip>
      <WaterLogin @session-changed="$emit('session-changed')" />
      <WaterSetting />
      <WaterInfo />
    </template>
  </v-app-bar>
</template>

<style scoped>
.water-header {
  background: linear-gradient(100deg, #29b6f6, #0288d1 60%, #7c4dff) !important;
  color: #fff;
}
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
