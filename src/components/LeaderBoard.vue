<script setup>
import { onMounted } from 'vue';
import { useLeaderboardStore } from '../stores/leaderboard.js';
import { useAuthStore } from '../stores/auth.js';
import ProBadge from './ProBadge.vue';

// 排行榜：連到 server 就用真數據（WS 即時更新），連唔到就出示範數據並標明。
const board = useLeaderboardStore();
const auth = useAuthStore();

onMounted(() => board.fetch());

const medalColor = (rank) => ['#ffb300', '#90a4ae', '#a1887f'][rank] ?? '#cfd8dc';
const initial = (nickname) => (nickname || '?').trim().charAt(0).toUpperCase();
</script>

<template>
  <section class="leaderboard" aria-label="排行榜">
    <div class="board-head">
      <h2><v-icon color="amber-darken-2">mdi-trophy</v-icon> 邊個飲得最多</h2>
      <div class="head-actions">
        <span class="live" :class="{ on: board.realtimeConnected }">
          <i />{{ board.realtimeConnected ? '即時更新' : '未連線' }}
        </span>
        <v-btn icon="mdi-refresh" size="small" variant="text" aria-label="重新整理" @click="board.fetch()" />
      </div>
    </div>

    <v-btn-toggle
      :model-value="board.period"
      mandatory
      density="comfortable"
      color="primary"
      class="period-toggle"
      @update:model-value="board.fetch($event)"
    >
      <v-btn value="today">今日</v-btn>
      <v-btn value="week">今個禮拜</v-btn>
    </v-btn-toggle>

    <v-alert
      v-if="board.source === 'demo'"
      type="info"
      variant="tonal"
      density="compact"
      class="demo-alert"
    >
      示範數據 — 未連到伺服器，呢度啲名同杯數都係假嘅，淨係俾你睇下個版面。
    </v-alert>

    <p v-if="board.source === 'loading'" class="empty">載入緊…</p>
    <p v-else-if="board.entries.length === 0" class="empty">
      暫時冇人上榜，快啲飲第一杯啦！
    </p>
    <ol v-else class="entries">
      <li
        v-for="(entry, index) in board.entries"
        :key="entry.userId"
        class="entry"
        :class="{ me: auth.user && entry.userId === auth.user.id, top: index < 3 }"
      >
        <span class="rank" :style="{ background: medalColor(index) }">{{ index + 1 }}</span>
        <span class="avatar">{{ initial(entry.nickname) }}</span>
        <span class="name">
          {{ entry.nickname }}
          <ProBadge v-if="entry.pro" small />
          <span v-if="auth.user && entry.userId === auth.user.id" class="me-tag">你</span>
        </span>
        <span class="cups"><v-icon size="18">mdi-cup-water</v-icon>{{ entry.cups }} 杯</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.leaderboard {
  width: min(560px, 100%);
  margin: 0 auto;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(8px);
  border: 1px solid #b3e5fc;
  border-radius: 20px;
  padding: 18px;
  box-shadow: 0 8px 24px rgba(2, 136, 209, 0.12);
}
.board-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.board-head h2 {
  margin: 0;
  font-size: 1.25rem;
  color: #01579b;
}
.head-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.live {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.78rem;
  color: #90a4ae;
}
.live i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #cfd8dc;
}
.live.on {
  color: #2e7d32;
}
.live.on i {
  background: #43a047;
  box-shadow: 0 0 0 3px rgba(67, 160, 71, 0.2);
}
.period-toggle {
  margin: 12px 0;
}
.demo-alert {
  margin-bottom: 12px;
  font-size: 0.88rem;
}
.empty {
  text-align: center;
  color: #78909c;
  padding: 24px 0;
}
.entries {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.entry {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 14px;
  background: #f5fbff;
  border: 1px solid #e1f5fe;
}
.entry.top {
  background: linear-gradient(120deg, #fff8e1, #f5fbff);
}
.entry.me {
  border-color: #29b6f6;
  box-shadow: 0 0 0 2px rgba(41, 182, 246, 0.25);
}
.rank {
  width: 28px;
  height: 28px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-weight: 800;
  font-size: 0.9rem;
}
.avatar {
  width: 36px;
  height: 36px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(140deg, #4fc3f7, #7c4dff);
  color: #fff;
  font-weight: 700;
}
.name {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: #263238;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.me-tag {
  font-size: 0.72rem;
  color: #0288d1;
  border: 1px solid #81d4fa;
  border-radius: 999px;
  padding: 0 6px;
}
.cups {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-weight: 700;
  color: #0277bd;
  font-variant-numeric: tabular-nums;
}
</style>
