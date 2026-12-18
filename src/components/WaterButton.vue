<script setup>
import { computed, ref } from 'vue';
import { useDrinkTimer } from '../composables/useDrinkTimer.js';
import { useWaterStore } from '../stores/water.js';
import { useNotificationStore } from '../stores/notification.js';
import { formatRemaining } from '../lib/waterLogic.js';

// 大水掣：水位隨倒數慢慢跌（draining），飲完㩒掣即刻 refill 返滿。
// 尺寸用 clamp 跟螢幕縮放，細電話都唔會爆版（舊版寫死 400px）。
const emit = defineEmits(['drank']);
const timer = useDrinkTimer();
const water = useWaterStore();
const notification = useNotificationStore();

const refilling = ref(false);
const splashKey = ref(0);

// 水面高度：viewBox 200x200，水位 y 由 196（乾）到 -10（滿到頂，波浪 crest 出界先真係滿）。
const waterY = computed(() => 196 - timer.level.value * 206);
const statusText = computed(() => (timer.overdue.value
  ? '夠鐘飲水喇！'
  : `下次提醒 ${formatRemaining(timer.remainingMs.value)}`));

async function drinkWater() {
  if (!notification.granted && notification.supported) {
    // 第一次㩒掣順便問通知權限，唔使另外搵掣開。
    notification.requestPermission();
  }
  water.drinkOneCup();
  refilling.value = true;
  splashKey.value += 1;
  timer.reset();
  emit('drank');
  setTimeout(() => { refilling.value = false; }, 950);
}
</script>

<template>
  <div class="water-button-wrap">
    <button
      type="button"
      class="drink-button"
      :class="{ overdue: timer.overdue.value, refilling }"
      :aria-label="`飲咗水，㩒掣記錄。${statusText}`"
      @click="drinkWater"
    >
      <svg class="glass" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <clipPath id="glass-clip">
            <circle cx="100" cy="100" r="96" />
          </clipPath>
          <linearGradient id="water-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4fc3f7" />
            <stop offset="100%" stop-color="#0288d1" />
          </linearGradient>
        </defs>
        <g clip-path="url(#glass-clip)">
          <rect width="200" height="200" fill="#e1f5fe" />
          <g class="water" :style="{ transform: `translateY(${waterY}px)` }">
            <path
              class="wave wave-back"
              d="M-200 6 Q-175 -6 -150 6 T-100 6 T-50 6 T0 6 T50 6 T100 6 T150 6 T200 6 T250 6 T300 6 T350 6 T400 6 V220 H-200 Z"
              fill="#81d4fa"
              opacity="0.65"
            />
            <path
              class="wave wave-front"
              d="M-200 10 Q-175 0 -150 10 T-100 10 T-50 10 T0 10 T50 10 T100 10 T150 10 T200 10 T250 10 T300 10 T350 10 T400 10 V220 H-200 Z"
              fill="url(#water-gradient)"
            />
          </g>
          <circle class="bubble b1" cx="62" cy="170" r="4" />
          <circle class="bubble b2" cx="128" cy="182" r="3" />
          <circle class="bubble b3" cx="96" cy="190" r="2.4" />
        </g>
        <circle cx="100" cy="100" r="96" fill="none" stroke="#b3e5fc" stroke-width="3" />
      </svg>
      <span class="cup-icon" aria-hidden="true">
        <i class="mdi mdi-cup-water" />
      </span>
      <span :key="splashKey" class="splash" aria-hidden="true">
        <i v-for="n in 8" :key="n" :style="{ '--i': n }" />
      </span>
    </button>
    <p class="status" :class="{ overdue: timer.overdue.value }">{{ statusText }}</p>
    <p class="hint">飲完水就㩒個掣</p>
  </div>
</template>

<style scoped>
.water-button-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.drink-button {
  position: relative;
  width: clamp(230px, 72vw, 340px);
  height: clamp(230px, 72vw, 340px);
  border: none;
  border-radius: 50%;
  padding: 0;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  box-shadow: 0 18px 40px rgba(2, 136, 209, 0.28);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.drink-button:hover {
  transform: translateY(-2px) scale(1.01);
}
.drink-button:active {
  transform: scale(0.97);
}
.drink-button.overdue {
  animation: thirsty 1.6s ease-in-out infinite;
}
@keyframes thirsty {
  0%, 100% { box-shadow: 0 18px 40px rgba(2, 136, 209, 0.28); }
  50% { box-shadow: 0 18px 52px rgba(255, 143, 0, 0.55); }
}
.glass {
  width: 100%;
  height: 100%;
  display: block;
  border-radius: 50%;
}
.water {
  /* 平時慢慢跌；refill 嗰陣用 .refilling 嘅 transition 衝返上去 */
  transition: transform 0.4s linear;
}
.refilling .water {
  transition: transform 0.9s cubic-bezier(0.22, 1.4, 0.36, 1);
}
.wave {
  animation: wave-slide 5s linear infinite;
}
.wave-back {
  animation-duration: 8s;
  animation-direction: reverse;
}
@keyframes wave-slide {
  from { transform: translateX(0); }
  to { transform: translateX(100px); }
}
.bubble {
  fill: rgba(255, 255, 255, 0.75);
  animation: bubble-rise 4.5s ease-in infinite;
}
.b2 { animation-delay: 1.4s; }
.b3 { animation-delay: 2.6s; }
@keyframes bubble-rise {
  0% { transform: translateY(0); opacity: 0; }
  25% { opacity: 0.9; }
  100% { transform: translateY(-105px); opacity: 0; }
}
.cup-icon .mdi { font-size: 64px; }
.cup-icon {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #fff;
  text-shadow: 0 2px 10px rgba(1, 87, 155, 0.45);
  pointer-events: none;
}
.splash {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.splash i {
  position: absolute;
  left: 50%;
  top: 12%;
  width: 7px;
  height: 7px;
  border-radius: 50% 50% 50% 0;
  background: #29b6f6;
  opacity: 0;
  transform: rotate(calc(var(--i) * 45deg)) translateY(0);
}
.refilling .splash i {
  animation: splash-out 0.75s ease-out;
}
@keyframes splash-out {
  0% { opacity: 1; transform: rotate(calc(var(--i) * 45deg)) translateY(-30px) scale(1); }
  100% { opacity: 0; transform: rotate(calc(var(--i) * 45deg)) translateY(-120px) scale(0.4); }
}
.status {
  margin: 10px 0 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #01579b;
  font-variant-numeric: tabular-nums;
}
.status.overdue {
  color: #e65100;
}
.hint {
  margin: 0;
  color: #607d8b;
  font-size: 0.9rem;
}
@media (prefers-reduced-motion: reduce) {
  .wave, .bubble, .drink-button.overdue, .refilling .splash i {
    animation: none;
  }
}
</style>
