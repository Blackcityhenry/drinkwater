import { computed, ref, watch } from 'vue';
import { shouldNotify, timerState } from '../lib/waterLogic.js';
import { readJSON, writeJSON } from '../lib/storage.js';
import { useSettingStore } from '../stores/setting.js';
import { useNotificationStore } from '../stores/notification.js';

const TARGET_KEY = 'drinkwater.targetAt.v1';
const LAST_NOTIFIED_KEY = 'drinkwater.lastNotifiedAt.v1';

// 單例 timer：邊個 component 用都係同一個倒數，dashboard 拎 WaterButton 去用都得。
// 用 target timestamp 計剩餘時間，背景 tab 被 throttle / 瞓醒返嚟都唔會 drift。
const now = ref(Date.now());
const targetAt = ref(readJSON(TARGET_KEY, null));
const lastNotifiedAt = ref(readJSON(LAST_NOTIFIED_KEY, null));
let ticker = null;
let started = false;

function persist() {
  writeJSON(TARGET_KEY, targetAt.value);
  writeJSON(LAST_NOTIFIED_KEY, lastNotifiedAt.value);
}

export function useDrinkTimer() {
  const setting = useSettingStore();
  const notification = useNotificationStore();

  if (!targetAt.value) {
    now.value = Date.now();
    targetAt.value = now.value + setting.intervalMs;
    persist();
  }

  const state = computed(() => timerState({
    targetAt: targetAt.value,
    intervalMs: setting.intervalMs,
    now: now.value,
  }));

  function fireReminder() {
    lastNotifiedAt.value = Date.now();
    persist();
    notification.notify('見字飲水！', '夠鐘飲杯水喇，飲完㩒個掣。');
    if (setting.soundEnabled) notification.playSound(setting.notiMp3);
  }

  function tick() {
    now.value = Date.now();
    if (shouldNotify({
      now: now.value,
      targetAt: targetAt.value,
      lastNotifiedAt: lastNotifiedAt.value,
      recurring: setting.recurringNoti,
    })) {
      fireReminder();
    }
  }

  function reset() {
    targetAt.value = Date.now() + setting.intervalMs;
    lastNotifiedAt.value = null;
    now.value = Date.now();
    persist();
  }

  if (!started) {
    started = true;
    // 開返個 app 嗰陣如果已經過咗鐘，唔好一開就彈通知嚇人：
    // 當已經提過一次，開咗「提到你飲為止」嘅話 5 分鐘後再提。
    if (targetAt.value <= Date.now()
      && (!lastNotifiedAt.value || lastNotifiedAt.value < targetAt.value)) {
      lastNotifiedAt.value = Date.now();
      persist();
    }
    ticker = setInterval(tick, 250);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) tick();
    });
    watch(() => setting.intervalMs, () => reset());
  }

  return {
    remainingMs: computed(() => state.value.remainingMs),
    overdue: computed(() => state.value.overdue),
    level: computed(() => state.value.level),
    targetAt,
    reset,
    tick,
    stop() {
      if (ticker) clearInterval(ticker);
      ticker = null;
      started = false;
    },
  };
}
