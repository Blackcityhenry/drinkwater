import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  REPEAT_NOTIFY_MS, cupsOn, currentStreak, dateKey, formatRemaining,
  lastNDayKeys, normalizeHistory, recordCup, removeCup, shiftDateKey,
  shouldNotify, timerState, totalCups,
} from '../src/lib/waterLogic.js';
import { base64urlToBuffer, bufferToBase64url } from '../src/lib/webauthn.js';

test('dateKey / shiftDateKey 跨月跨年', () => {
  assert.equal(dateKey(new Date(2026, 11, 17)), '2026-12-17');
  assert.equal(shiftDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDateKey('2026-03-01', -1), '2026-02-28');
  assert.deepEqual(lastNDayKeys(3, '2026-12-17'), ['2026-12-15', '2026-12-16', '2026-12-17']);
});

test('history 記錄同清理壞數據', () => {
  let history = normalizeHistory({ '2026-12-17': '3', bad: 9, '2026-12-16': -2, '2026-12-15': 2.7 });
  assert.deepEqual(history, { '2026-12-17': 3, '2026-12-15': 2 });
  history = recordCup(history, '2026-12-17');
  assert.equal(cupsOn(history, '2026-12-17'), 4);
  history = removeCup(history, '2026-12-15');
  history = removeCup(history, '2026-12-15');
  assert.equal(cupsOn(history, '2026-12-15'), 0);
  assert.equal(totalCups(history), 4);
  assert.deepEqual(normalizeHistory(null), {});
  assert.deepEqual(normalizeHistory('junk'), {});
});

test('streak：今日未達標唔斷，斷咗一日就歸零', () => {
  const history = { '2026-12-17': 3, '2026-12-16': 8, '2026-12-15': 9, '2026-12-14': 1 };
  assert.equal(currentStreak(history, 8, '2026-12-17'), 2);
  assert.equal(currentStreak({ ...history, '2026-12-17': 8 }, 8, '2026-12-17'), 3);
  assert.equal(currentStreak({}, 8, '2026-12-17'), 0);
});

test('timerState 用 target timestamp，唔 drift', () => {
  const targetAt = 1_000_000;
  assert.equal(timerState({ targetAt, intervalMs: 1800000, now: targetAt - 900000 }).level, 0.5);
  assert.equal(timerState({ targetAt, intervalMs: 1800000, now: targetAt + 60000 }).overdue, true);
  assert.equal(timerState({ targetAt, intervalMs: 1800000, now: targetAt + 60000 }).level, 0);
  assert.equal(timerState({ targetAt, intervalMs: 1800000, now: targetAt - 9999999 }).level, 1);
});

test('shouldNotify：夠鐘提一次，recurring 每 5 分鐘，唔再每秒 spam', () => {
  const targetAt = 1_000_000;
  assert.equal(shouldNotify({ now: targetAt - 1, targetAt, lastNotifiedAt: null, recurring: true }), false);
  assert.equal(shouldNotify({ now: targetAt, targetAt, lastNotifiedAt: null, recurring: false }), true);
  // 提過之後 1 秒：唔提
  assert.equal(shouldNotify({ now: targetAt + 1000, targetAt, lastNotifiedAt: targetAt, recurring: true }), false);
  // 5 分鐘後：再提
  assert.equal(shouldNotify({
    now: targetAt + REPEAT_NOTIFY_MS, targetAt, lastNotifiedAt: targetAt, recurring: true,
  }), true);
  // 冇開 recurring：永遠唔提第二次
  assert.equal(shouldNotify({
    now: targetAt + REPEAT_NOTIFY_MS * 10, targetAt, lastNotifiedAt: targetAt, recurring: false,
  }), false);
  // 上一輪提過、重置咗新 target：新一輪夠鐘要提
  assert.equal(shouldNotify({
    now: targetAt + 1800000, targetAt: targetAt + 1800000, lastNotifiedAt: targetAt, recurring: false,
  }), true);
});

test('formatRemaining', () => {
  assert.equal(formatRemaining(0), '夠鐘飲水喇！');
  assert.equal(formatRemaining(61000), '1:01');
  assert.equal(formatRemaining(3661000), '1:01:01');
});

test('webauthn base64url roundtrip', () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255]);
  const encoded = bufferToBase64url(bytes.buffer);
  assert.ok(!/[+/=]/.test(encoded));
  assert.deepEqual(new Uint8Array(base64urlToBuffer(encoded)), bytes);
});
