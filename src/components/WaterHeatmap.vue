<script setup>
import { computed } from 'vue';
import { useWaterStore } from '../stores/water.js';
import { useSettingStore } from '../stores/setting.js';
import { cupsOn, dateKey } from '../lib/waterLogic.js';

// GitHub commit heatmap 式飲水記錄：最近 26 個禮拜，一格一日，
// 顏色深淺跟當日杯數 / 每日目標。數據嚟自本地 history。
const WEEKS = 26;
const water = useWaterStore();
const setting = useSettingStore();

function keyOf(date) {
  return dateKey(date);
}

const columns = computed(() => {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  // 對齊到今個禮拜日，成個 grid 以禮拜做 column。
  const end = new Date(today);
  end.setDate(end.getDate() + (6 - end.getDay()));
  const start = new Date(end);
  start.setDate(start.getDate() - (WEEKS * 7 - 1));

  const cols = [];
  for (let w = 0; w < WEEKS; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      const key = keyOf(date);
      const cups = cupsOn(water.history, key);
      const future = date > today;
      const ratio = setting.goalCups > 0 ? cups / setting.goalCups : 0;
      let level = 0;
      if (cups > 0) level = 1;
      if (ratio >= 0.5) level = 2;
      if (ratio >= 0.75) level = 3;
      if (ratio >= 1) level = 4;
      days.push({ key, cups, level, future, today: key === keyOf(today) });
    }
    cols.push(days);
  }
  return cols;
});

const totalInRange = computed(() => columns.value.flat()
  .filter((d) => !d.future)
  .reduce((sum, d) => sum + d.cups, 0));
</script>

<template>
  <section class="heatmap-card" aria-label="飲水熱力圖">
    <div class="head">
      <h2>飲水熱力圖</h2>
      <p>最近半年飲咗 {{ totalInRange }} 杯</p>
    </div>
    <div class="scroll">
      <div class="grid" role="img" :aria-label="`最近半年飲水記錄，共 ${totalInRange} 杯`">
        <div v-for="(col, wi) in columns" :key="wi" class="col">
          <span
            v-for="day in col"
            :key="day.key"
            class="cell"
            :class="[`level-${day.level}`, { future: day.future, today: day.today }]"
            :title="`${day.key}：${day.cups} 杯`"
          />
        </div>
      </div>
    </div>
    <div class="legend" aria-hidden="true">
      <span>少</span>
      <span v-for="n in 5" :key="n" class="cell" :class="`level-${n - 1}`" />
      <span>多</span>
      <span class="goal-note">最深色 = 達標（{{ setting.goalCups }} 杯）</span>
    </div>
  </section>
</template>

<style scoped>
.heatmap-card {
  width: min(620px, 100%);
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(8px);
  border: 1px solid #b3e5fc;
  border-radius: 20px;
  padding: 16px 18px 14px;
  box-shadow: 0 8px 24px rgba(2, 136, 209, 0.12);
}
.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.head h2 {
  margin: 0;
  font-size: 1.05rem;
  color: #263238;
}
.head p {
  margin: 0;
  color: #607d8b;
  font-size: 0.88rem;
}
.scroll {
  overflow-x: auto;
  padding: 12px 2px 6px;
  scrollbar-width: thin;
}
.grid {
  display: flex;
  gap: 3px;
  width: max-content;
  margin: 0 auto;
}
.col {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.cell {
  width: 13px;
  height: 13px;
  border-radius: 3px;
  background: #eceff1;
  flex: none;
}
.cell.level-1 { background: #b3e5fc; }
.cell.level-2 { background: #4fc3f7; }
.cell.level-3 { background: #039be5; }
.cell.level-4 { background: #01579b; }
.cell.future { visibility: hidden; }
.cell.today { outline: 2px solid #ff8f00; outline-offset: 1px; }
.legend {
  display: flex;
  align-items: center;
  gap: 3px;
  color: #607d8b;
  font-size: 0.78rem;
  margin-top: 6px;
}
.legend .cell {
  width: 11px;
  height: 11px;
}
.goal-note {
  margin-left: 8px;
}
</style>
