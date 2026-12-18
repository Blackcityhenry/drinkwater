<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import WaterHeader from './components/WaterHeader.vue';
import FloatingNav from './components/FloatingNav.vue';
import { WaterRealtime } from './api/realtime.js';
import { useAuthStore } from './stores/auth.js';
import { useWaterStore } from './stores/water.js';
import { useLeaderboardStore } from './stores/leaderboard.js';

const auth = useAuthStore();
const water = useWaterStore();
const board = useLeaderboardStore();

let realtime = null;

function onOnline() {
  water.syncPending();
}

onMounted(async () => {
  realtime = new WaterRealtime({
    onStatus: (status) => {
      board.realtimeConnected = status === 'connected';
    },
    onEvent: (event) => {
      board.applyRealtime(event);
      // 另一部機飲咗水：刷新今日杯數。
      if (event?.type === 'cup' && auth.user && event.userId === auth.user.id) {
        water.refreshToday();
      }
    },
  });
  realtime.connect();
  window.addEventListener('online', onOnline);

  if (auth.isLoggedIn) {
    await auth.refreshMe();
    await water.syncPending();
    await water.refreshToday();
  }
});

onBeforeUnmount(() => {
  realtime?.close();
  window.removeEventListener('online', onOnline);
});

function onSessionChanged() {
  // token 變咗，重連 WS 俾 server 認身份；登出就變返匿名連線。
  realtime?.reconnect();
}
</script>

<template>
  <div class="app">
    <WaterHeader @session-changed="onSessionChanged" />
    <main class="app-main">
      <router-view />
    </main>
    <FloatingNav />
    <footer class="app-footer">
      見字飲水・飲多啲水，身體好啲
    </footer>
  </div>
</template>

<style scoped>
.app-main {
  background:
    radial-gradient(600px 300px at 15% -5%, rgba(79, 195, 247, 0.35), transparent 60%),
    radial-gradient(500px 260px at 90% 0%, rgba(124, 77, 255, 0.18), transparent 60%),
    linear-gradient(180deg, #e1f5fe 0%, #f5fbff 45%, #ffffff 100%);
  min-height: calc(100dvh - 64px);
}
.app-footer {
  text-align: center;
  padding: 14px 14px 96px;
  color: #90a4ae;
  font-size: 0.82rem;
  background: #fff;
}
</style>
