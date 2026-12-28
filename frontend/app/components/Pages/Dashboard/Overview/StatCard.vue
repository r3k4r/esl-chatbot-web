<script setup lang="ts">
import type { LearnerStat } from '~/common/types/dashboard-overview-types'

// One number under the greeting, with a line that says what it's measured against, and
// either a progress bar or (when there is no number yet) the way to get one.
defineProps<{ stat: LearnerStat }>()
</script>

<template>
  <div class="dash-card flex flex-col p-4 sm:p-5">
    <div class="flex items-center gap-2.5" :style="`--hue:${stat.hue}`">
      <span class="hue-tile grid size-9 shrink-0 place-items-center rounded-lg">
        <AppIconsax :name="stat.icon" type="bold" :size="20" class="hue-icon" />
      </span>
      <AppText size="14" weight="medium" color="neutral-600" class-list="leading-snug">{{ stat.label }}</AppText>
    </div>
    <AppText size="24" weight="semibold" class-list="mt-3 leading-tight tabular-nums">{{ stat.value }}</AppText>
    <AppText size="14" color="neutral-600" class-list="mt-1">{{ stat.sub }}</AppText>
    <div v-if="stat.progress !== undefined" class="mt-auto pt-3">
      <div class="h-2 overflow-hidden rounded-full bg-surface-well">
        <div class="h-full rounded-full bg-brand-primary transition-[width] duration-500 ease-out" :style="{ width: `${stat.progress}%` }" />
      </div>
    </div>
    <div v-else-if="stat.action" class="mt-auto pt-3">
      <AppButton variant="secondary" size="36" radius="8" :to="stat.action.to" :text="stat.action.text" class-list="h-auto min-h-9 w-full whitespace-normal px-2 py-1.5 text-center leading-snug" />
    </div>
  </div>
</template>
