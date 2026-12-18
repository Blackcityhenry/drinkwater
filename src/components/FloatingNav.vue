<script setup>
import { useRoute } from 'vue-router';

const route = useRoute();
</script>

<template>
  <nav class="floating-nav" aria-label="主要">
    <router-link to="/" class="nav-item" :class="{ active: route.name === 'home' }">
      <i class="mdi mdi-cup-water" aria-hidden="true" />
      <span>飲水</span>
    </router-link>
    <router-link
      to="/leaderboard"
      class="nav-item"
      :class="{ active: route.name === 'leaderboard' }"
    >
      <i class="mdi mdi-trophy" aria-hidden="true" />
      <span>排行榜</span>
    </router-link>
    <router-link
      to="/me"
      class="nav-item"
      :class="{ active: route.name === 'profile' }"
    >
      <i class="mdi mdi-account" aria-hidden="true" />
      <span>個人頁</span>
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
  width: max-content;
  max-width: calc(100vw - 24px);
  gap: 4px;
  padding: 6px;
  border-radius: 999px;
  background: linear-gradient(100deg, #29b6f6, #0288d1 60%, #7c4dff);
  box-shadow: 0 12px 32px rgba(2, 136, 209, 0.38);
}
.nav-item .mdi { font-size: 22px; }
.nav-item {
  display: inline-flex;
  flex: none;
  align-items: center;
  white-space: nowrap;
  gap: 6px;
  padding: 9px 20px;
  border-radius: 999px;
  color: rgba(255, 255, 255, 0.82);
  font-weight: 700;
  font-size: 0.95rem;
  text-decoration: none;
  transition: background 0.2s ease, color 0.2s ease, transform 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}
.nav-item:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.14);
}
.nav-item:active {
  transform: scale(0.96);
}
.nav-item.active {
  background: #fff;
  color: #01579b;
  box-shadow: 0 6px 16px rgba(1, 40, 70, 0.28);
}
@media (max-width: 420px) {
  .nav-item { padding: 8px 14px; font-size: 0.9rem; gap: 4px; }
  .nav-item .mdi { font-size: 20px; }
}
</style>
