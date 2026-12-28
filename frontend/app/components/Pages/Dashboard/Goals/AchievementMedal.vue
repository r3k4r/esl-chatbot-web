<script lang="ts">
// A scalloped medal edge: 14 soft waves around a circle.
const EDGE = Array.from({ length: 141 }, (_, i) => {
  const a = (i / 140) * 2 * Math.PI
  const r = 43 + 2.6 * Math.cos(14 * a)
  return `${(50 + r * Math.sin(a)).toFixed(2)},${(50 - r * Math.cos(a)).toFixed(2)}`
}).join(' ')
</script>

<script setup lang="ts">
import type { Achievement } from '~/common/types/achievement-types'

// Earned: a coloured medal with ribbons. Not yet: the same badge in grey, with a ring in
// its colour that fills up to show how far the learner is.
defineProps<{ badge: Achievement; large?: boolean }>()
const clip = useId()
const RING = 2 * Math.PI * 45
</script>

<template>
  <div :class="['medal relative shrink-0', large ? 'w-24 max-sm:w-20' : 'w-18 max-sm:w-15']" :style="`--hue:${badge.hue}`" aria-hidden="true">
    <svg viewBox="0 0 100 112" class="block w-full">
      <template v-if="badge.earned">
        <clipPath :id="clip"><polygon :points="EDGE" /></clipPath>
        <path class="ribbon" d="M27 74 18 110l14-6 9 8 8-32ZM73 74l9 36-14-6-9 8-8-32Z" />
        <polygon class="metal" :points="EDGE" />
        <circle class="face" cx="50" cy="50" r="34" />
        <path :clip-path="`url(#${clip})`" class="shine" d="M-30 0H-8L-38 100H-60Z" />
      </template>
      <template v-else>
        <circle class="face-off" cx="50" cy="50" r="36" />
        <circle class="track" cx="50" cy="50" r="45" />
        <circle v-if="badge.progress" class="ring" cx="50" cy="50" r="45" transform="rotate(-90 50 50)"
          :stroke-dasharray="RING" :stroke-dashoffset="RING * (1 - badge.progress)" :style="`--from:${RING}`" />
      </template>
    </svg>
    <AppIconsax :name="badge.icon" :type="badge.earned ? 'bold' : 'linear'" :size="large ? 36 : 26"
      :color="badge.earned ? 'var(--color-neutral-50)' : 'var(--medal-icon)'"
      class="absolute left-1/2 top-[44.6%] -translate-x-1/2 -translate-y-1/2" />
  </div>
</template>

<style scoped>
.medal { --medal: oklch(0.66 0.16 var(--hue)); --medal-icon: oklch(0.58 0.11 var(--hue)); }
:global(.dark .medal) { --medal-icon: oklch(0.76 0.1 var(--hue)); }
.metal { fill: var(--medal); }
.face { fill: oklch(0.58 0.155 var(--hue)); stroke: oklch(0.84 0.1 var(--hue)); stroke-width: 2; }
.ribbon { fill: oklch(0.5 0.13 var(--hue)); }
.face-off { fill: var(--surface-raised); }
.track { fill: none; stroke: var(--surface-well); stroke-width: 6; }
.ring { fill: none; stroke: var(--medal); stroke-width: 6; stroke-linecap: round; animation: medal-ring 700ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
.shine { fill: oklch(0.98 0.02 var(--hue) / 0.45); animation: medal-shine 900ms 350ms cubic-bezier(0.22, 1, 0.36, 1) both; }
@keyframes medal-ring { from { stroke-dashoffset: var(--from); } }
@keyframes medal-shine { to { transform: translateX(200px); } }
@media (prefers-reduced-motion: reduce) {
  .ring, .shine { animation: none; }
}
</style>
