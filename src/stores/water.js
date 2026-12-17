import { defineStore } from 'pinia';
import {
  cupsOn, currentStreak, dateKey, lastNDayKeys, newEventId,
  normalizeHistory, recordCup, removeCup, totalCups,
} from '../lib/waterLogic.js';
import { readJSON, readString, writeJSON } from '../lib/storage.js';
import { fetchToday, postDrink } from '../api/client.js';
import { useAuthStore } from './auth.js';
import { useSettingStore } from './setting.js';

const HISTORY_KEY = 'drinkwater.history.v1';
const PENDING_KEY = 'drinkwater.pendingEvents.v1';
const LEGACY_TOTAL_KEY = 'drinkwater.legacyTotal.v1';

function loadState() {
  const history = normalizeHistory(readJSON(HISTORY_KEY, {}));
  let legacyTotal = readJSON(LEGACY_TOTAL_KEY, null);
  if (legacyTotal == null) {
    // 舊版得一個總數 cupsOfWaterDrank，唔知邊日飲。保留做「之前累積」，
    // 唔好塞入今日扮今日飲咗。
    const old = Number(readString('cupsOfWaterDrank', '0'));
    legacyTotal = Number.isFinite(old) && old > 0 ? Math.floor(old) : 0;
    writeJSON(LEGACY_TOTAL_KEY, legacyTotal);
  }
  return {
    history,
    legacyTotal,
    pendingEvents: readJSON(PENDING_KEY, []),
    syncState: 'local', // local | syncing | synced | error
    lastSyncAt: null,
    syncing: false,
  };
}

export const useWaterStore = defineStore('water', {
  state: loadState,
  getters: {
    todayKey: () => dateKey(),
    todayCups(state) {
      return cupsOn(state.history, dateKey());
    },
    totalAllTime(state) {
      return state.legacyTotal + totalCups(state.history);
    },
    streak(state) {
      return currentStreak(state.history, useSettingStore().goalCups);
    },
    last7Days(state) {
      return lastNDayKeys(7).map((key) => ({ key, cups: cupsOn(state.history, key) }));
    },
    pendingCount: (state) => state.pendingEvents.length,
  },
  actions: {
    persist() {
      writeJSON(HISTORY_KEY, this.history);
      writeJSON(PENDING_KEY, this.pendingEvents);
    },
    drinkOneCup() {
      const key = dateKey();
      this.history = recordCup(this.history, key);
      const event = { id: newEventId(), dateKey: key, at: new Date().toISOString() };
      this.pendingEvents = [...this.pendingEvents, event];
      this.persist();
      this.syncPending();
      return event;
    },
    // 撳錯咗扣返一杯。未同步嘅 event 直接取消；已同步嘅 server 冇 undo
    // endpoint，本地扣咗之後 refresh 可能會加返（見 docs/API_CONTRACT.md）。
    undoOneCup() {
      const key = dateKey();
      if (cupsOn(this.history, key) <= 0) return false;
      this.history = removeCup(this.history, key);
      const idx = this.pendingEvents.map((e) => e.dateKey).lastIndexOf(key);
      if (idx >= 0) {
        this.pendingEvents = this.pendingEvents.filter((_, i) => i !== idx);
      }
      this.persist();
      return true;
    },
    // 登入咗先同步；未登入就淨係本地記，pending 留住等登入後再上傳。
    async syncPending() {
      const auth = useAuthStore();
      if (!auth.isLoggedIn || this.syncing || this.pendingEvents.length === 0) {
        if (!auth.isLoggedIn) this.syncState = 'local';
        return;
      }
      this.syncing = true;
      this.syncState = 'syncing';
      try {
        while (this.pendingEvents.length > 0) {
          const [event] = this.pendingEvents;
          const result = await postDrink(event);
          this.pendingEvents = this.pendingEvents.slice(1);
          if (result?.dateKey && typeof result.cups === 'number') {
            // server 數字大過本地（另一部機飲咗）就跟 server。
            if (result.cups > cupsOn(this.history, result.dateKey)) {
              this.history = { ...this.history, [result.dateKey]: result.cups };
            }
          }
          this.persist();
        }
        this.syncState = 'synced';
        this.lastSyncAt = new Date().toISOString();
      } catch {
        this.syncState = 'error'; // pending 留低，下次開 app / 上線再試
      } finally {
        this.syncing = false;
      }
    },
    async refreshToday() {
      const auth = useAuthStore();
      if (!auth.isLoggedIn) return;
      try {
        const result = await fetchToday(dateKey());
        if (result?.dateKey && typeof result.cups === 'number'
          && result.cups > cupsOn(this.history, result.dateKey)) {
          this.history = { ...this.history, [result.dateKey]: result.cups };
          this.persist();
        }
        this.syncState = this.pendingEvents.length ? this.syncState : 'synced';
        this.lastSyncAt = new Date().toISOString();
      } catch {
        this.syncState = 'error';
      }
    },
  },
});
