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
      <h2><i class="mdi mdi-trophy trophy-icon" aria-hidden="true" /> 邊個飲得最多</h2>
      <div class="head-actions">
        <span class="live" :class="{ on: board.realtimeConnected }">
          <i />{{ board.realtimeConnected ? '即時更新' : '未連線' }}
        </span>
        <button
          type="button"
          class="btn btn-text btn-small refresh-btn"
          aria-label="重新整理"
          @click="board.fetch()"
        >
          <i class="mdi mdi-refresh" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div class="period-toggle" role="group" aria-label="排行榜時段">
      <button
        type="button"
        :class="{ active: board.period === 'today' }"
        :aria-pressed="board.period === 'today'"
        @click="board.fetch('today')"
      >
        今日
      </button>
      <button
        type="button"
        :class="{ active: board.period === 'week' }"
        :aria-pressed="board.period === 'week'"
        @click="board.fetch('week')"
      >
        今個禮拜
      </button>
    </div>

    <div v-if="board.source === 'demo'" class="alert alert-info demo-alert" role="alert">
      示範數據 — 未連到伺服器，呢度啲名同杯數都係假嘅，淨係俾你睇下個版面。
    </div>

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
        <span class="cups"><i class="mdi mdi-cup-water" aria-hidden="true" />{{ entry.cups }} 杯</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.leaderboard {
  width: min(560px, 100%);
  margin: 0 auto;
  background: #fff;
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
.trophy-icon { color: #f9a825; }
.refresh-btn .mdi { font-size: 20px; }
.period-toggle {
  display: inline-flex;
  gap: 4px;
  margin: 12px 0;
  padding: 4px;
  border-radius: 999px;
  background: #e1f5fe;
}
.period-toggle button {
  border: none;
  border-radius: 999px;
  padding: 7px 20px;
  background: transparent;
  color: #546e7a;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease;
  -webkit-tap-highlight-color: transparent;
}
.period-toggle button.active {
  background: #0288d1;
  color: #fff;
  box-shadow: 0 4px 12px rgba(2, 136, 209, 0.3);
}
.cups .mdi { font-size: 18px; }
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
