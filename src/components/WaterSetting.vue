<script setup>
import { ref } from 'vue';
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
  <v-tooltip location="bottom" text="設定">
    <template #activator="{ props }">
      <v-btn v-bind="props" icon="mdi-cog" class="text-white" aria-label="設定" @click="dialog = true" />
    </template>
  </v-tooltip>

  <v-dialog v-model="dialog" max-width="480">
    <v-card rounded="xl">
      <v-card-title class="pt-4">設定</v-card-title>
      <v-card-text>
        <v-select
          :model-value="setting.intervalMs"
          label="隔幾耐飲一次水"
          color="primary"
          :items="intervalOptions"
          item-value="interval"
          item-title="text"
          @update:model-value="setting.setIntervalMs($event)"
        />
        <v-select
          :model-value="setting.goalCups"
          label="每日目標（杯）"
          color="primary"
          :items="goalOptions"
          @update:model-value="setting.setGoalCups($event)"
        />
        <v-select
          :model-value="setting.notiMp3"
          label="通知聲"
          color="primary"
          :items="soundOptions"
          append-icon="mdi-play"
          @click:append="playDemo"
          @update:model-value="setting.setNotiMp3($event)"
        />
        <v-switch
          :model-value="setting.soundEnabled"
          color="primary"
          label="通知有聲"
          hide-details
          @update:model-value="setting.setSoundEnabled($event)"
        />
        <v-switch
          :model-value="setting.recurringNoti"
          color="primary"
          label="提到你飲為止（每 5 分鐘提一次）"
          hide-details
          @update:model-value="setting.setRecurringNoti($event)"
        />
        <v-alert
          v-if="notification.supported && !notification.granted"
          type="warning"
          variant="tonal"
          density="compact"
          class="mt-3"
        >
          通知權限未開，夠鐘嗰陣淨係會喺頁面度提你。
          <v-btn size="small" variant="text" @click="notification.requestPermission()">打開提醒</v-btn>
        </v-alert>
        <v-alert v-else-if="!notification.supported" type="info" variant="tonal" density="compact" class="mt-3">
          呢個瀏覽器唔支援通知，開住頁面先會提你飲水。
        </v-alert>
      </v-card-text>
      <v-card-actions class="pa-4 pt-0">
        <v-spacer />
        <v-btn color="primary" variant="flat" @click="dialog = false">收皮</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
