<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import { useAuthStore } from '../stores/auth.js';
import { useWaterStore } from '../stores/water.js';
import { createPairing, fetchPairingStatus } from '../api/client.js';
import ProBadge from './ProBadge.vue';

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
let pairingPoll = null;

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
  pairingMessage.value = '';
  try {
    const data = await createPairing();
    const url = `${window.location.origin}/pair?code=${encodeURIComponent(data.code)}`;
    const { default: QRCode } = await import('qrcode');
    pairing.value = {
      ...data,
      qrDataUrl: await QRCode.toDataURL(url, { width: 220, margin: 1 }),
    };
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
  <v-tooltip location="bottom" :text="auth.isLoggedIn ? `嗨，${auth.nickname}` : '登入'">
    <template #activator="{ props }">
      <v-btn v-bind="props" icon="mdi-account" class="text-white" aria-label="登入" @click="dialog = true" />
    </template>
  </v-tooltip>

  <v-dialog v-model="dialog" max-width="480">
    <v-card rounded="xl">
      <v-card-title class="pt-4">
        {{ auth.isLoggedIn ? '你個戶口' : '飲水都要登入' }}
      </v-card-title>
      <v-card-text>
        <v-alert v-if="auth.lastError" type="error" variant="tonal" density="compact" class="mb-3">
          {{ auth.lastError }}
        </v-alert>
        <v-alert v-if="pairingMessage" type="success" variant="tonal" density="compact" class="mb-3">
          {{ pairingMessage }}
        </v-alert>

        <template v-if="!auth.isLoggedIn">
          <p class="mb-1">Q: 點解飲杯水都要登入？</p>
          <p class="mb-4">
            A: 登入咗之後可以跨裝置記錄你飲咗幾多杯水，仲可以上排行榜；
            唔登入就淨係記本機。你諗你。唔使用戶名密碼，一㩒就開到戶口。
          </p>
          <v-text-field
            v-model="nickname"
            label="花名（可留空）"
            color="primary"
            density="comfortable"
            @keyup.enter="loginAnonymous"
          />
          <v-btn
            block
            color="primary"
            size="large"
            :loading="auth.busy"
            @click="loginAnonymous"
          >
            一㩒開戶口
          </v-btn>

          <v-divider class="my-5" />
          <p class="mb-2">已經喺另一部機登入咗？入配對碼或者掃嗰邊個 QR：</p>
          <div class="d-flex ga-2">
            <v-text-field
              v-model="pairingCodeInput"
              label="配對碼"
              color="primary"
              density="comfortable"
              hide-details
              @keyup.enter="claimCode"
            />
            <v-btn
              color="primary"
              variant="tonal"
              :disabled="!pairingCodeInput.trim()"
              :loading="auth.busy"
              @click="claimCode"
            >
              配對
            </v-btn>
          </div>

          <v-divider class="my-5" />
          <v-btn block variant="outlined" prepend-icon="mdi-fingerprint" :loading="auth.busy" @click="loginPasskey">
            用 Passkey 登入
          </v-btn>
        </template>

        <template v-else>
          <p class="who">
            嗨，{{ auth.nickname }}
            <ProBadge v-if="auth.isPro" />
          </p>
          <p class="text-medium-emphasis mb-4">杯數會自動同步去其他裝置，排行榜見到你。</p>

          <div v-if="pairing" class="pairing">
            <img :src="pairing.qrDataUrl" alt="配對 QR code" width="220" height="220" />
            <p class="pairing-code">{{ pairing.code }}</p>
            <p class="text-medium-emphasis">
              用新裝置掃 QR 或者入呢個碼{{ pairingSecondsLeft ? `（${pairingSecondsLeft} 秒後過期）` : '' }}
            </p>
          </div>
          <v-btn v-else block color="primary" variant="tonal" prepend-icon="mdi-qrcode" @click="startPairing">
            加另一部裝置
          </v-btn>

          <v-btn
            block
            variant="outlined"
            prepend-icon="mdi-fingerprint"
            class="mt-3"
            :loading="auth.busy"
            @click="bindPasskey"
          >
            綁定 Passkey（可選，穩陣啲）
          </v-btn>
          <v-btn block variant="text" color="error" class="mt-2" @click="logout">
            登出
          </v-btn>
        </template>
      </v-card-text>
      <v-card-actions class="pa-4 pt-0">
        <v-spacer />
        <v-btn color="primary" variant="flat" @click="dialog = false">
          {{ auth.isLoggedIn ? '收皮' : '唔登入住' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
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
.pairing-code {
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: 0.25em;
  color: #01579b;
  margin: 6px 0 2px;
}
</style>
