import { defineStore } from 'pinia';
import { readJSON, readString, writeJSON, writeString } from '../lib/storage.js';

const KEY = 'drinkwater.settings.v1';

function loadSettings() {
  const saved = readJSON(KEY, null);
  if (saved) return saved;
  // 舊版（cloudflare branch）逐個 key 咁存，第一次開新版就搬過嚟。
  return {
    intervalMs: readJSON('drinkingIntervalModel', 1800000),
    notiMp3: readString('notiMp3', 'water.mp3'),
    recurringNoti: readJSON('recurringNoti', false),
    soundEnabled: true,
    goalCups: 8,
  };
}

export const useSettingStore = defineStore('setting', {
  state: () => loadSettings(),
  actions: {
    persist() {
      writeJSON(KEY, {
        intervalMs: this.intervalMs,
        notiMp3: this.notiMp3,
        recurringNoti: this.recurringNoti,
        soundEnabled: this.soundEnabled,
        goalCups: this.goalCups,
      });
      // 舊 key 繼續寫，萬一 rollback 去舊版都仲有設定。
      writeJSON('drinkingIntervalModel', this.intervalMs);
      writeString('notiMp3', this.notiMp3);
      writeJSON('recurringNoti', this.recurringNoti);
    },
    setIntervalMs(value) { this.intervalMs = value; this.persist(); },
    setNotiMp3(value) { this.notiMp3 = value; this.persist(); },
    setRecurringNoti(value) { this.recurringNoti = value; this.persist(); },
    setSoundEnabled(value) { this.soundEnabled = value; this.persist(); },
    setGoalCups(value) { this.goalCups = value; this.persist(); },
  },
});
