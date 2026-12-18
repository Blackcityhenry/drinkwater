<script setup>
import { ref } from 'vue';
import BaseDialog from './BaseDialog.vue';
import { useSettingStore } from '../stores/setting.js';
import { useNotificationStore } from '../stores/notification.js';

const setting = useSettingStore();
const notification = useNotificationStore();
const dialog = ref(false);

const intervalOptions = [
  { interval: 10000, text: '十秒鐘（試下個通知）' },
  { interval: 900000, text: '三個字' },
  { interval: 1800000, text: '半個鐘' },
  { interval: 3600000, text: '一個鐘' },
  { interval: 5400000, text: '個半鐘' },
  { interval: 7200000, text: '兩個鐘' },
];
const soundOptions = [
  { value: 'water.mp3', title: '倒水聲' },
  { value: 'minecraft-drinking.mp3', title: 'Minecraft 飲水聲' },
];
const goalOptions = Array.from({ length: 13 }, (_, i) => i + 4);

function playDemo() {
  notification.playSound(setting.notiMp3);
}
</script>

<template>
  <button
    type="button"
    class="icon-btn"
    data-tooltip="設定"
    aria-label="設定"
    @click="dialog = true"
  >
    <i class="mdi mdi-cog" aria-hidden="true" />
  </button>

  <BaseDialog v-model="dialog" title="設定">
    <div class="card-text">
      <label class="field">
        <span class="field-label">隔幾耐飲一次水</span>
        <select
          :value="setting.intervalMs"
          @change="setting.setIntervalMs(Number($event.target.value))"
        >
          <option v-for="opt in intervalOptions" :key="opt.interval" :value="opt.interval">
            {{ opt.text }}
          </option>
        </select>
      </label>
      <label class="field">
        <span class="field-label">每日目標（杯）</span>
        <select
          :value="setting.goalCups"
          @change="setting.setGoalCups(Number($event.target.value))"
        >
          <option v-for="n in goalOptions" :key="n" :value="n">{{ n }}</option>
        </select>
      </label>
      <label class="field">
        <span class="field-label">通知聲</span>
        <span class="select-with-action">
          <select
            :value="setting.notiMp3"
            @change="setting.setNotiMp3($event.target.value)"
          >
            <option v-for="opt in soundOptions" :key="opt.value" :value="opt.value">
              {{ opt.title }}
            </option>
          </select>
          <button type="button" class="btn btn-tonal" aria-label="試聽通知聲" @click="playDemo">
            <i class="mdi mdi-play" aria-hidden="true" />
          </button>
        </span>
      </label>
      <label class="switch-row">
        <span class="switch">
          <input
            type="checkbox"
            :checked="setting.soundEnabled"
            @change="setting.setSoundEnabled($event.target.checked)"
          />
          <span class="track" />
        </span>
        通知有聲
      </label>
      <label class="switch-row">
        <span class="switch">
          <input
            type="checkbox"
            :checked="setting.recurringNoti"
            @change="setting.setRecurringNoti($event.target.checked)"
          />
          <span class="track" />
        </span>
        提到你飲為止（每秒提一次）
      </label>
      <div
        v-if="notification.supported && !notification.granted"
        class="alert alert-warning mt-3"
        role="alert"
      >
        通知權限未開，夠鐘嗰陣淨係會喺頁面度提你。
        <button type="button" class="btn btn-text btn-small" @click="notification.requestPermission()">打開提醒</button>
      </div>
      <div v-else-if="!notification.supported" class="alert alert-info mt-3" role="alert">
        呢個瀏覽器唔支援通知，開住頁面先會提你飲水。
      </div>
    </div>
    <div class="card-actions">
      <span class="spacer" />
      <button type="button" class="btn btn-primary" @click="dialog = false">收皮</button>
    </div>
  </BaseDialog>
</template>
