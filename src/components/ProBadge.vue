<script setup>
// PRO 身份徽章：純裝飾。設計係一粒漸變水滴 + PRO 字，唔跟藍剔嗰套。
defineProps({
  small: { type: Boolean, default: false },
});
</script>

<template>
  <span class="pro-badge" :class="{ small }" title="PRO 用戶">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.7c3.2 4.1 6 7.6 6 10.8a6 6 0 1 1-12 0C6 10.3 8.8 6.8 12 2.7z" />
    </svg>
    PRO
  </span>
</template>

<style scoped>
.pro-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 1px 7px 1px 4px;
  border-radius: 999px;
  background: linear-gradient(120deg, #00b0ff, #7c4dff);
  color: #fff;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  line-height: 1.5;
  box-shadow: 0 2px 6px rgba(41, 121, 255, 0.35);
  vertical-align: middle;
  flex: none;
}
.pro-badge svg {
  width: 11px;
  height: 11px;
  fill: #fff;
}
.pro-badge.small {
  font-size: 0.6rem;
  padding: 0 6px 0 3px;
}
</style>
