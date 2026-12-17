<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';
import { useWaterStore } from '../stores/water.js';

// 掃 QR 入嚟嘅配對頁：/pair?code=XXXX。㩒掣先 claim，唔會一開頁就登入咗。
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const water = useWaterStore();

const code = computed(() => String(route.query.code || ''));
const done = ref(false);

async function claim() {
  try {
    await auth.claimPairingCode(code.value);
    done.value = true;
    await water.syncPending();
    await water.refreshToday();
    setTimeout(() => router.push('/'), 1200);
  } catch { /* auth.lastError 顯示 */ }
}
</script>

<template>
  <main class="pair-view">
    <v-card rounded="xl" class="pair-card">
      <v-card-title class="pt-4">裝置配對</v-card-title>
      <v-card-text>
        <v-alert v-if="done" type="success" variant="tonal">
          配對成功，嗨 {{ auth.nickname }}！返去飲水先。
        </v-alert>
        <template v-else>
          <v-alert v-if="auth.lastError" type="error" variant="tonal" density="compact" class="mb-3">
            {{ auth.lastError }}
          </v-alert>
          <p v-if="code">
            你將會用配對碼 <strong class="code">{{ code }}</strong> 登入呢部裝置，
            杯數會同另一部機同步。
          </p>
          <p v-else>條 link 冇配對碼喎，返去另一部機再產生一個 QR 啦。</p>
        </template>
      </v-card-text>
      <v-card-actions class="pa-4 pt-0">
        <v-btn variant="text" to="/">唔配住</v-btn>
        <v-spacer />
        <v-btn
          v-if="code && !done"
          color="primary"
          variant="flat"
          :loading="auth.busy"
          @click="claim"
        >
          見字配對
        </v-btn>
      </v-card-actions>
    </v-card>
  </main>
</template>

<style scoped>
.pair-view {
  padding: 28px 16px 40px;
  max-width: 560px;
  margin: 0 auto;
  width: 100%;
}
.code {
  letter-spacing: 0.2em;
  color: #01579b;
}
</style>
