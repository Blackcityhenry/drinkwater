<script setup>
import { computed } from 'vue';
import { useWaterStore } from '../stores/water.js';
import { useSettingStore } from '../stores/setting.js';
import { useAuthStore } from '../stores/auth.js';

// 今日進度 + 連續達標 + 近七日 + 同步狀態。本地模式全部照行。
const water = useWaterStore();
const setting = useSettingStore();
const auth = useAuthStore();

const progress = computed(() => Math.min(100, (water.todayCups / setting.goalCups) * 100));
const goalReached = computed(() => water.todayCups >= setting.goalCups);
const max7 = computed(() => Math.max(setting.goalCups, ...water.last7Days.map((d) => d.cups), 1));
const weekday = (key) => '日一二三四五六'[new Date(`${key}T12:00:00`).getDay()];

const syncText = computed(() => {
  if (!auth.isLoggedIn) return '本地模式，未登入';
  if (water.syncState === 'syncing') return '同步緊…';
  if (water.syncState === 'error') return `同步唔到，${water.pendingCount} 杯等緊上傳`;
  if (water.pendingCount > 0) return `${water.pendingCount} 杯等緊上傳`;
  return '已同步';
});
</script>

<template>
  <section class="cups-card" aria-label="飲水記錄">
    <div class="row main">
      <div>
        <p class="today">
          今日飲咗 <strong>{{ water.todayCups }}</strong> / {{ setting.goalCups }} 杯
          <span v-if="goalReached" class="goal-ok">達標喇，好嘢！</span>
        </p>
        <p class="sub">
          一路以嚟你已經飲左{{ water.totalAllTime }}杯水
          <template v-if="water.streak > 0">・連續達標 {{ water.streak }} 日</template>
        </p>
      </div>
      <v-btn
        v-if="water.todayCups > 0"
        size="small"
        variant="text"
        color="blue-grey"
        @click="water.undoOneCup()"
      >
        撳錯咗，扣返一杯
      </v-btn>
    </div>

    <div class="progress" role="progressbar" :aria-valuenow="water.todayCups" :aria-valuemax="setting.goalCups">
      <div class="progress-fill" :style="{ width: `${progress}%` }" />
    </div>

    <div class="week" aria-label="近七日">
      <div v-for="day in water.last7Days" :key="day.key" class="day">
        <div class="bar-track">
          <div
            class="bar"
            :class="{ reached: day.cups >= setting.goalCups }"
            :style="{ height: `${(day.cups / max7) * 100}%` }"
          />
        </div>
        <span class="day-cups">{{ day.cups }}</span>
        <span class="day-label">{{ weekday(day.key) }}</span>
      </div>
    </div>

    <p class="sync">
      <v-icon size="14">{{ auth.isLoggedIn ? 'mdi-cloud-check-outline' : 'mdi-cellphone' }}</v-icon>
      {{ syncText }}
    </p>
  </section>
</template>

<style scoped>
.cups-card {
  width: min(520px, 100%);
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(8px);
  border: 1px solid #b3e5fc;
  border-radius: 20px;
  padding: 16px 18px 12px;
  box-shadow: 0 8px 24px rgba(2, 136, 209, 0.12);
}
.row.main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  flex-wrap: wrap;
}
.today {
  margin: 0;
  font-size: 1.05rem;
  color: #263238;
}
.today strong {
  font-size: 1.5rem;
  color: #0288d1;
}
.goal-ok {
  color: #2e7d32;
  font-weight: 700;
}
.sub {
  margin: 2px 0 0;
  color: #607d8b;
  font-size: 0.88rem;
}
.progress {
  margin-top: 12px;
  height: 12px;
  border-radius: 999px;
  background: #e1f5fe;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #4fc3f7, #0288d1);
  transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.week {
  display: flex;
  justify-content: space-between;
  margin-top: 14px;
  padding: 0 4px;
}
.day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  width: 36px;
}
.bar-track {
  height: 52px;
  width: 18px;
  display: flex;
  align-items: flex-end;
  background: #eceff1;
  border-radius: 6px;
  overflow: hidden;
}
.bar {
  width: 100%;
  min-height: 3px;
  background: #81d4fa;
  border-radius: 6px 6px 0 0;
  transition: height 0.5s ease;
}
.bar.reached {
  background: linear-gradient(180deg, #29b6f6, #0277bd);
}
.day-cups {
  font-size: 0.8rem;
  font-weight: 700;
  color: #37474f;
}
.day-label {
  font-size: 0.72rem;
  color: #90a4ae;
}
.sync {
  margin: 10px 0 2px;
  color: #78909c;
  font-size: 0.8rem;
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>
