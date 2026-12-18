<script setup>
import { ref } from 'vue';
import { useNotificationStore } from '../stores/notification.js';

const notification = useNotificationStore();
const dialog = ref(false);
</script>

<template>
  <v-tooltip location="bottom" text="咩嚟">
    <template #activator="{ props }">
      <v-btn v-bind="props" icon="mdi-information-outline" class="text-white" aria-label="咩嚟" @click="dialog = true" />
    </template>
  </v-tooltip>

  <v-dialog v-model="dialog" max-width="480">
    <v-card rounded="xl">
      <v-card-title class="pt-4">見字飲水</v-card-title>
      <v-card-text>
        <p>你可以開住呢個網做其他野，我會每隔一段時間提你飲水。</p>
        <p class="mt-2">飲完水就㩒個掣。</p>
        <p class="mt-2">如果你早過我提你就飲咗水，都可以㩒掣重置計時。</p>
        <p class="mt-2">
          唔登入都用得，杯數記喺本機；登入之後會跨裝置同步，仲可以上排行榜同人鬥飲。
        </p>
        <p class="mt-2 text-medium-emphasis">
          提提你：通知要開住頁面（或者安裝咗 PWA）先收到，閂晒瀏覽器就提唔到你喇。
        </p>
      </v-card-text>
      <v-card-actions class="pa-4 pt-0">
        <v-btn
          v-if="notification.supported && !notification.granted"
          variant="tonal"
          @click="notification.requestPermission()"
        >
          打開提醒
        </v-btn>
        <v-spacer />
        <v-btn color="primary" variant="flat" @click="dialog = false">收皮</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
