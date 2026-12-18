<script setup>
import { onBeforeUnmount, watch } from 'vue';

// 共用 dialog：backdrop 㩒出面閂、Escape 閂、role=dialog。
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
});
const emit = defineEmits(['update:modelValue']);

function close() {
  emit('update:modelValue', false);
}

function onKeydown(event) {
  if (event.key === 'Escape') close();
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) document.addEventListener('keydown', onKeydown);
    else document.removeEventListener('keydown', onKeydown);
  },
);
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));
</script>

<template>
  <Teleport to="body">
    <div v-if="modelValue" class="dialog-backdrop" @click.self="close">
      <div class="card dialog-card" role="dialog" aria-modal="true" :aria-label="title">
        <h2 v-if="title" class="card-title">{{ title }}</h2>
        <slot />
      </div>
    </div>
  </Teleport>
</template>
