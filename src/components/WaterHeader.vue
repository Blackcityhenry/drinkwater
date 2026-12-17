<script setup>
import { useRoute } from 'vue-router';
import WaterLogin from './WaterLogin.vue';
import WaterSetting from './WaterSetting.vue';
import WaterInfo from './WaterInfo.vue';
import ProBadge from './ProBadge.vue';
import { useAuthStore } from '../stores/auth.js';

defineEmits(['session-changed']);
const route = useRoute();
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
      <nav class="nav" aria-label="主要">
        <v-btn
          to="/"
          variant="text"
          class="text-white nav-btn"
          :class="{ active: route.name === 'home' }"
          prepend-icon="mdi-cup-water"
        >
          飲水
        </v-btn>
        <v-btn
          to="/leaderboard"
          variant="text"
          class="text-white nav-btn"
          :class="{ active: route.name === 'leaderboard' }"
          prepend-icon="mdi-trophy"
        >
          排行榜
        </v-btn>
      </nav>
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
.nav-btn {
  border-radius: 999px;
}
.nav-btn.active {
  background: rgba(255, 255, 255, 0.22);
}
@media (max-width: 560px) {
  .who {
    display: none;
  }
  .nav-btn :deep(.v-btn__content) {
    font-size: 0.85rem;
  }
}
</style>
