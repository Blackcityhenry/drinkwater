<script setup>
import { useRoute } from 'vue-router';

const route = useRoute();
</script>

<template>
  <nav class="floating-nav" aria-label="主要">
    <router-link to="/" class="nav-item" :class="{ active: route.name === 'home' }">
      <v-icon size="22">mdi-cup-water</v-icon>
      <span>飲水</span>
    </router-link>
    <router-link
      to="/leaderboard"
      class="nav-item"
      :class="{ active: route.name === 'leaderboard' }"
    >
      <v-icon size="22">mdi-trophy</v-icon>
      <span>排行榜</span>
    </router-link>
  </nav>
</template>

<style scoped>
.floating-nav {
  position: fixed;
  left: 50%;
  bottom: calc(14px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  gap: 4px;
  padding: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(14px) saturate(1.4);
  -webkit-backdrop-filter: blur(14px) saturate(1.4);
  border: 1px solid rgba(179, 229, 252, 0.9);
  box-shadow: 0 12px 32px rgba(2, 136, 209, 0.28);
}
.nav-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 20px;
  border-radius: 999px;
  color: #546e7a;
  font-weight: 700;
  font-size: 0.95rem;
  text-decoration: none;
  transition: background 0.2s ease, color 0.2s ease, transform 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}
.nav-item:hover {
  color: #0277bd;
}
.nav-item:active {
  transform: scale(0.96);
}
.nav-item.active {
  background: linear-gradient(100deg, #29b6f6, #0288d1 60%, #7c4dff);
  color: #fff;
  box-shadow: 0 6px 16px rgba(2, 136, 209, 0.35);
}
</style>
