<script setup>
import WaterCups from '../components/WaterCups.vue';
import WaterHeatmap from '../components/WaterHeatmap.vue';
import ProBadge from '../components/ProBadge.vue';
import { useAuthStore } from '../stores/auth.js';
import { useWaterStore } from '../stores/water.js';

const auth = useAuthStore();
const water = useWaterStore();
</script>

<template>
  <main class="profile-view">
    <header class="profile-head">
      <span class="avatar"><i class="mdi mdi-cup-water" aria-hidden="true" /></span>
      <div>
        <h1>
          {{ auth.isLoggedIn ? auth.nickname : '本地水怪' }}
          <ProBadge v-if="auth.isPro" />
        </h1>
        <p>
          一路以嚟飲咗 {{ water.totalAllTime }} 杯
          <template v-if="water.streak > 0">・連續達標 {{ water.streak }} 日</template>
          <template v-if="!auth.isLoggedIn">・本地模式，未登入</template>
        </p>
      </div>
    </header>
    <WaterCups />
    <WaterHeatmap />
  </main>
</template>

<style scoped>
.profile-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
  padding: 28px 16px 110px;
  max-width: 760px;
  margin: 0 auto;
  width: 100%;
}
.profile-head {
  display: flex;
  align-items: center;
  gap: 16px;
  width: min(620px, 100%);
}
.avatar {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  color: #fff;
  font-size: 36px;
  background: linear-gradient(135deg, #29b6f6, #7c4dff);
  box-shadow: 0 10px 24px rgba(2, 136, 209, 0.3);
  flex: none;
}
.profile-head h1 {
  margin: 0;
  font-size: 1.5rem;
  color: #263238;
  display: flex;
  align-items: center;
  gap: 8px;
}
.profile-head p {
  margin: 4px 0 0;
  color: #607d8b;
}
</style>
