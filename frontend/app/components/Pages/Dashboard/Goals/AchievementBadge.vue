<script setup lang="ts">
import type { Achievement } from '~/common/types/achievement-types'

// One medal. Earned: a full-colour medal with a slow shine. Not yet: the same medal, quiet,
// inside a ring in its own colour that fills up with progress.
const props = defineProps<{ achievement: Achievement; delay?: number }>()

const RING = 2 * Math.PI * 45
const gradientId = computed(() => `medal-${props.achievement.id}`)
const count = (n: number) => n.toLocaleString('en-US')
const detail = computed(() => {
  const { earned, value, target, unit } = props.achievement
  return earned ? `${count(target)} ${unit}` : `${count(value)} / ${count(target)} ${unit}`
})
</script>

<template>
  <li class="group flex flex-col items-center text-center animate-card-enter" :style="`--delay:${delay ?? 0}ms`">
    <div class="medal relative size-20 md:size-24" :class="{ earned: achievement.earned }">
      <svg viewBox="0 0 100 100" class="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <linearGradient :id="gradientId" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" :stop-color="achievement.colors[0]" />
            <stop offset="1" :stop-color="achievement.colors[1]" />
          </linearGradient>
        </defs>
        <template v-if="!achievement.earned">
          <circle cx="50" cy="50" r="45" fill="none" stroke="var(--surface-well)" stroke-width="6" />
          <circle v-if="achievement.value" class="medal-ring" cx="50" cy="50" r="45" fill="none" :stroke="`url(#${gradientId})`" stroke-width="6"
            stroke-linecap="round" transform="rotate(-90 50 50)" :stroke-dasharray="RING"
            :stroke-dashoffset="RING * (1 - achievement.progress / 100)" :style="`--ring:${RING}`" />
        </template>
        <!-- Rounded hexagon: the thick round-joined stroke softens its corners -->
        <polygon points="50,20 76,35 76,65 50,80 24,65 24,35" stroke-width="12" stroke-linejoin="round"
          :transform="achievement.earned ? 'translate(50 50) scale(1.28) translate(-50 -50)' : 'translate(50 50) scale(0.94) translate(-50 -50)'"
          :fill="achievement.earned ? `url(#${gradientId})` : 'var(--surface-raised)'"
          :stroke="achievement.earned ? `url(#${gradientId})` : 'var(--surface-raised)'" />
        <polygon v-if="achievement.earned" points="50,20 76,35 76,65 50,80 24,65 24,35" fill="none" stroke="#fff" stroke-opacity="0.45"
          stroke-width="1.5" stroke-linejoin="round" />
      </svg>
      <span class="absolute inset-0 grid place-items-center">
        <AppIconsax :name="achievement.icon" :type="achievement.earned ? 'bold' : 'linear'"
          :color="achievement.earned ? '#ffffff' : achievement.colors[0]" :size="30" />
      </span>
    </div>

    <AppText size="14" weight="semibold" class-list="mt-3 leading-tight" style="color:var(--text-heading)">{{ achievement.title }}</AppText>
    <AppText size="14" class-list="mt-1 leading-snug tabular-nums max-md:text-xs" style="color:var(--text-muted)">{{ detail }}</AppText>
    <span class="sr-only">{{ achievement.earned ? 'Earned' : 'Not earned yet' }}</span>
  </li>
</template>

<style scoped>
.medal { transition: transform 300ms cubic-bezier(0.16, 1, 0.3, 1); }
.group:hover .medal { transform: translateY(-3px) rotate(-3deg); }
.medal-ring { animation: ring-fill 900ms cubic-bezier(0.22, 1, 0.36, 1) 250ms backwards; }
@keyframes ring-fill { from { stroke-dashoffset: var(--ring); } }

/* A band of light crosses an earned medal every few seconds. */
.earned::after {
  content: '';
  position: absolute;
  inset: 0;
  clip-path: polygon(50% 4%, 90% 27%, 90% 73%, 50% 96%, 10% 73%, 10% 27%);
  background: linear-gradient(115deg, transparent 40%, rgb(255 255 255 / 0.5) 50%, transparent 60%) no-repeat 150% 0 / 250% 100%;
  animation: shine 5s ease-in-out infinite;
}
@keyframes shine {
  0%, 60% { background-position: 150% 0; }
  100% { background-position: -50% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .medal, .medal-ring, .earned::after { transition: none; animation: none; }
}
</style>
