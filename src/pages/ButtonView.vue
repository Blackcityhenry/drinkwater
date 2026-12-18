<script setup>
import WaterButton from '../components/WaterButton.vue';
import WaterCups from '../components/WaterCups.vue';
</script>

<template>
  <main class="button-view">
    <WaterButton />
    <WaterCups />
    <router-link to="/leaderboard" class="board-link">
      <v-icon size="18">mdi-trophy</v-icon>
      睇下邊個飲得最多 →
    </router-link>
  </main>
</template>

<style scoped>
.button-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 22px;
  padding: 28px 16px 110px;
  max-width: 720px;
  margin: 0 auto;
  width: 100%;
}
.board-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #0277bd;
  font-weight: 600;
  text-decoration: none;
}
.board-link:hover {
  text-decoration: underline;
}
</style>
