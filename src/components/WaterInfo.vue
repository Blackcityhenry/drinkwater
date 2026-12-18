<script setup>
import { ref } from 'vue';
import BaseDialog from './BaseDialog.vue';
import { useNotificationStore } from '../stores/notification.js';

const notification = useNotificationStore();
const dialog = ref(false);
</script>

<template>
  <button
    type="button"
    class="icon-btn"
    data-tooltip="咩嚟"
    aria-label="咩嚟"
    @click="dialog = true"
  >
    <i class="mdi mdi-information-outline" aria-hidden="true" />
  </button>

  <BaseDialog v-model="dialog" title="見字飲水">
    <div class="card-text">
        <p>你可以開住呢個網做其他野，我會每隔一段時間提你飲水。</p>
        <p class="mt-2">飲完水就㩒個掣。</p>
        <p class="mt-2">如果你早過我提你就飲咗水，都可以㩒掣重置計時。</p>
        <p class="mt-2">
          唔登入都用得，杯數記喺本機；登入之後會跨裝置同步，仲可以上排行榜同人鬥飲。
        </p>
        <p class="mt-2 text-muted">
          提提你：通知要開住頁面（或者安裝咗 PWA）先收到，閂晒瀏覽器就提唔到你喇。
        </p>
    </div>
    <div class="card-actions">
      <button
        v-if="notification.supported && !notification.granted"
        type="button"
        class="btn btn-tonal"
        @click="notification.requestPermission()"
      >
        打開提醒
      </button>
      <span class="spacer" />
      <button type="button" class="btn btn-primary" @click="dialog = false">收皮</button>
    </div>
  </BaseDialog>
</template>
