<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useAuthStore } from '../stores/auth.js';
import { useWaterStore } from '../stores/water.js';
import { createPairing, fetchPairingStatus } from '../api/client.js';
import ProBadge from './ProBadge.vue';
import BaseDialog from './BaseDialog.vue';

// Fighter Auth 入口：匿名戶口（一㩒開，唔使用戶名密碼）+ QR pairing 加裝置
// + 可選 passkey。Server（Project 3）未上線嗰陣會誠實報錯，唔扮成功。
const emit = defineEmits(['session-changed']);
const auth = useAuthStore();
const water = useWaterStore();

const dialog = ref(false);
const nickname = ref('');
const pairingCodeInput = ref('');
const pairing = ref(null); // { pairingId, code, expiresAt, qrDataUrl }
const pairingMessage = ref('');
const pairingLoading = ref(false);
let pairingPoll = null;
let qrCodeModule = null;
function preloadQrCode() {
  // 開 dialog 就預載 QR chunk，撳掣嗰陣唔使等下載。
  qrCodeModule ??= import('qrcode').then((m) => m.default).catch(() => null);
  return qrCodeModule;
}
watch(dialog, (open) => { if (open) preloadQrCode(); });

const pairingSecondsLeft = computed(() => {
  if (!pairing.value?.expiresAt) return 0;
  return Math.max(0, Math.round((new Date(pairing.value.expiresAt) - Date.now()) / 1000));
});

function stopPairingPoll() {
  if (pairingPoll) clearInterval(pairingPoll);
  pairingPoll = null;
}
onBeforeUnmount(stopPairingPoll);

async function afterLogin() {
  emit('session-changed');
  await water.syncPending();
  await water.refreshToday();
}

async function loginAnonymous() {
  try {
    await auth.loginAnonymous(nickname.value);
    await afterLogin();
  } catch { /* error 已經入咗 auth.lastError，喺 dialog 顯示 */ }
}

async function claimCode() {
  try {
    await auth.claimPairingCode(pairingCodeInput.value);
    pairingCodeInput.value = '';
    await afterLogin();
  } catch { /* 同上 */ }
}

async function loginPasskey() {
  try {
    await auth.loginWithPasskey();
    await afterLogin();
  } catch { /* 同上 */ }
}

async function bindPasskey() {
  pairingMessage.value = '';
  try {
    await auth.bindPasskey();
    pairingMessage.value = 'Passkey 綁好喇，下次可以用佢登入。';
  } catch { /* 同上 */ }
}

async function startPairing() {
  // createPairing 唔經 auth.run()，auth.busy 唔會郁，要自己守門：
  // 生成要幾秒，期間 disable 個掣，唔好俾 user 狂㩒開一堆碼。
  if (pairingLoading.value) return;
  pairingLoading.value = true;
  pairingMessage.value = '';
  try {
    const data = await createPairing();
    // 配對碼即刻顯示，QR 之後先 render，唔好俾 chunk 下載拖住成個流程。
    pairing.value = { ...data, qrDataUrl: null };
    const url = `${window.location.origin}/pair?code=${encodeURIComponent(data.code)}`;
    preloadQrCode().then(async (QRCode) => {
      if (!QRCode || pairing.value?.pairingId !== data.pairingId) return;
      const qrDataUrl = await QRCode.toDataURL(url, { width: 220, margin: 1 });
      if (pairing.value?.pairingId === data.pairingId) {
        pairing.value = { ...pairing.value, qrDataUrl };
      }
    }).catch(() => { /* QR 出唔到都仲有配對碼可以用 */ });
    stopPairingPoll();
    pairingPoll = setInterval(async () => {
      try {
        const status = await fetchPairingStatus(data.pairingId);
        if (status.status === 'claimed') {
          stopPairingPoll();
          pairing.value = null;
          pairingMessage.value = '新裝置配對成功！';
        } else if (status.status === 'expired' || pairingSecondsLeft.value <= 0) {
          stopPairingPoll();
          pairing.value = null;
          pairingMessage.value = '配對碼過期喇，再產生一個啦。';
        }
      } catch {
        stopPairingPoll();
      }
    }, 3000);
  } catch (error) {
    auth.lastError = error.message;
  } finally {
    pairingLoading.value = false;
  }
}

async function logout() {
  stopPairingPoll();
  pairing.value = null;
  await auth.logout();
  emit('session-changed');
}
</script>

<template>
  <button
    type="button"
    class="icon-btn"
    :data-tooltip="auth.isLoggedIn ? `嗨，${auth.nickname}` : '登入'"
    aria-label="登入"
    @click="dialog = true"
  >
    <i class="mdi mdi-account" aria-hidden="true" />
  </button>

  <BaseDialog v-model="dialog" :title="auth.isLoggedIn ? '你個戶口' : '飲水都要登入'">
    <div class="card-text">
      <div v-if="auth.lastError" class="alert alert-error mb-3" role="alert">
        {{ auth.lastError }}
      </div>
      <div v-if="pairingMessage" class="alert alert-success mb-3" role="alert">
        {{ pairingMessage }}
      </div>

        <template v-if="!auth.isLoggedIn">
          <p class="mb-1">Q: 點解飲杯水都要登入？</p>
          <p class="mb-4">
            A: 登入咗之後可以跨裝置記錄你飲咗幾多杯水，仲可以上排行榜；
            唔登入就淨係記本機。你諗你。唔使用戶名密碼，一㩒就開到戶口。
          </p>
          <label class="field">
            <span class="field-label">花名（可留空）</span>
            <input
              v-model="nickname"
              type="text"
              autocomplete="nickname"
              @keyup.enter="loginAnonymous"
            />
          </label>
          <button
            type="button"
            class="btn btn-primary btn-block btn-large"
            :disabled="auth.busy"
            @click="loginAnonymous"
          >
            <span v-if="auth.busy" class="spinner" aria-hidden="true" />
            一㩒開戶口
          </button>

          <hr class="divider" />
          <p class="mb-2">已經喺另一部機登入咗？入配對碼或者掃嗰邊個 QR：</p>
          <div class="field-row">
            <label class="field">
              <span class="field-label">配對碼</span>
              <input
                v-model="pairingCodeInput"
                type="text"
                autocomplete="one-time-code"
                @keyup.enter="claimCode"
              />
            </label>
            <button
              type="button"
              class="btn btn-tonal"
              :disabled="!pairingCodeInput.trim() || auth.busy"
              @click="claimCode"
            >
              <span v-if="auth.busy" class="spinner" aria-hidden="true" />
              配對
            </button>
          </div>

          <hr class="divider" />
          <button
            type="button"
            class="btn btn-outlined btn-block"
            :disabled="auth.busy"
            @click="loginPasskey"
          >
            <span v-if="auth.busy" class="spinner" aria-hidden="true" />
            <i class="mdi mdi-fingerprint" aria-hidden="true" />
            用 Passkey 登入
          </button>
        </template>

        <template v-else>
          <p class="who">
            嗨，{{ auth.nickname }}
            <ProBadge v-if="auth.isPro" />
          </p>
          <p class="text-muted mb-4">杯數會自動同步去其他裝置，排行榜見到你。</p>

          <div v-if="pairing" class="pairing">
            <img v-if="pairing.qrDataUrl" :src="pairing.qrDataUrl" alt="配對 QR code" width="220" height="220" />
            <p v-else class="text-muted pairing-qr-loading"><span class="spinner" aria-hidden="true" /> QR 生成緊…</p>
            <p class="pairing-code">{{ pairing.code }}</p>
            <p class="text-muted">
              用新裝置掃 QR 或者入呢個碼{{ pairingSecondsLeft ? `（${pairingSecondsLeft} 秒後過期）` : '' }}
            </p>
          </div>
          <button
            v-else
            type="button"
            class="btn btn-tonal btn-block"
            :disabled="pairingLoading"
            :aria-busy="pairingLoading"
            @mouseenter="preloadQrCode"
            @focus="preloadQrCode"
            @click="startPairing"
          >
            <span v-if="pairingLoading" class="spinner" aria-hidden="true" />
            <i v-else class="mdi mdi-qrcode" aria-hidden="true" />
            {{ pairingLoading ? 'Gen緊配對碼...' : '加另一部裝置' }}
          </button>

          <button
            type="button"
            class="btn btn-outlined btn-block mt-3"
            :disabled="auth.busy"
            @click="bindPasskey"
          >
            <span v-if="auth.busy" class="spinner" aria-hidden="true" />
            <i class="mdi mdi-fingerprint" aria-hidden="true" />
            綁定 Passkey（可選，穩陣啲）
          </button>
          <button type="button" class="btn btn-text btn-error btn-block mt-2" @click="logout">
            登出
          </button>
        </template>
    </div>
    <div class="card-actions">
      <span class="spacer" />
      <button type="button" class="btn btn-primary" @click="dialog = false">
        {{ auth.isLoggedIn ? '收皮' : '唔登入住' }}
      </button>
    </div>
  </BaseDialog>
</template>

<style scoped>
.who {
  font-size: 1.15rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
}
.pairing {
  text-align: center;
}
.pairing img {
  border-radius: 12px;
  border: 1px solid #e1f5fe;
}
.pairing-qr-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 220px;
}
.pairing-code {
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: 0.25em;
  color: #01579b;
  margin: 6px 0 2px;
}
</style>
