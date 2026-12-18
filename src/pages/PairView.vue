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
    <section class="card pair-card" aria-label="裝置配對">
      <h1 class="card-title">裝置配對</h1>
      <div class="card-text">
        <div v-if="done" class="alert alert-success" role="alert">
          配對成功，嗨 {{ auth.nickname }}！返去飲水先。
        </div>
        <template v-else>
          <div v-if="auth.lastError" class="alert alert-error mb-3" role="alert">
            {{ auth.lastError }}
          </div>
          <p v-if="code">
            你將會用配對碼 <strong class="code">{{ code }}</strong> 登入呢部裝置，
            杯數會同另一部機同步。
          </p>
          <p v-else>條 link 冇配對碼喎，返去另一部機再產生一個 QR 啦。</p>
        </template>
      </div>
      <div class="card-actions">
        <router-link to="/" class="btn btn-text">唔配住</router-link>
        <span class="spacer" />
        <button
          v-if="code && !done"
          type="button"
          class="btn btn-primary"
          :disabled="auth.busy"
          @click="claim"
        >
          <span v-if="auth.busy" class="spinner" aria-hidden="true" />
          見字配對
        </button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.pair-view {
  padding: 28px 16px 110px;
  max-width: 560px;
  margin: 0 auto;
  width: 100%;
}
.code {
  letter-spacing: 0.2em;
  color: #01579b;
}
</style>
