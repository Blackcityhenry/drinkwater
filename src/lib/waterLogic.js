// 純邏輯，唔掂 DOM / localStorage，方便 unit test 同 dashboard 重用。

export const REPEAT_NOTIFY_MS = 5 * 60 * 1000; // 「提到你飲為止」：每 5 分鐘提一次，唔再每秒 spam

export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return dateKey(date);
}

export function lastNDayKeys(n, today = dateKey()) {
  return Array.from({ length: n }, (_, i) => shiftDateKey(today, i - (n - 1)));
}

export function normalizeHistory(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
      const n = Math.floor(Number(value));
      if (Number.isFinite(n) && n > 0) out[key] = n;
    }
  }
  return out;
}

export function cupsOn(history, key) {
  return history?.[key] ?? 0;
}

export function recordCup(history, key) {
  return { ...history, [key]: cupsOn(history, key) + 1 };
}

export function removeCup(history, key) {
  const next = { ...history };
  const n = cupsOn(next, key) - 1;
  if (n > 0) next[key] = n;
  else delete next[key];
  return next;
}

export function totalCups(history) {
  return Object.values(history ?? {}).reduce((sum, n) => sum + n, 0);
}

// 連續達標日數。今日未達標唔會斷 streak，由琴日開始數。
export function currentStreak(history, goal, today = dateKey()) {
  if (!goal || goal <= 0) return 0;
  let streak = 0;
  let key = cupsOn(history, today) >= goal ? today : shiftDateKey(today, -1);
  while (cupsOn(history, key) >= goal) {
    streak += 1;
    key = shiftDateKey(key, -1);
  }
  return streak;
}

// 用 target timestamp 計，唔靠 interval 累加，背景 tab throttle 都唔會 drift。
export function timerState({ targetAt, intervalMs, now = Date.now() }) {
  const remainingMs = targetAt - now;
  const level = intervalMs > 0
    ? Math.min(1, Math.max(0, remainingMs / intervalMs))
    : 0;
  return {
    remainingMs,
    overdueMs: Math.max(0, -remainingMs),
    overdue: remainingMs <= 0,
    level, // 1 = 滿水，0 = 乾晒
  };
}

export function shouldNotify({ now, targetAt, lastNotifiedAt, recurring, repeatMs = REPEAT_NOTIFY_MS }) {
  if (now < targetAt) return false;
  if (!lastNotifiedAt || lastNotifiedAt < targetAt) return true; // 夠鐘第一次
  if (!recurring) return false;
  return now - lastNotifiedAt >= repeatMs;
}

export function formatRemaining(ms) {
  if (ms <= 0) return '夠鐘飲水喇！';
  const totalSec = Math.ceil(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function newEventId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
