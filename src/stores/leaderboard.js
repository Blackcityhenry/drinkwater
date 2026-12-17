import { defineStore } from 'pinia';
import { fetchLeaderboard } from '../api/client.js';
import { dateKey } from '../lib/waterLogic.js';
import { DEMO_LEADERBOARD } from '../lib/demoLeaderboard.js';

export const useLeaderboardStore = defineStore('leaderboard', {
  state: () => ({
    period: 'today', // today | week
    entries: [],
    source: 'loading', // loading | api | demo
    realtimeConnected: false,
    lastUpdatedAt: null,
  }),
  actions: {
    async fetch(period = this.period) {
      this.period = period;
      try {
        const data = await fetchLeaderboard(period, dateKey());
        this.entries = Array.isArray(data.entries) ? data.entries : [];
        this.source = 'api';
      } catch {
        // 連唔到 server：俾示範數據睇版面，UI 會標明係示範，唔扮真。
        this.entries = DEMO_LEADERBOARD;
        this.source = 'demo';
      }
      this.lastUpdatedAt = new Date().toISOString();
    },
    applyRealtime(event) {
      if (event?.type === 'leaderboard' && event.period === this.period
        && Array.isArray(event.entries)) {
        this.entries = event.entries;
        this.source = 'api';
        this.lastUpdatedAt = new Date().toISOString();
      }
    },
  },
});
