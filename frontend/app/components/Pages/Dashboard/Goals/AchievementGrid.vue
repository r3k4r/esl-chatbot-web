<script setup lang="ts">
import type { Achievement } from '~/common/types/achievement-types'

// The learner's badges: the one they are closest to in front, the others beside it.
const props = defineProps<{ achievements: Achievement[]; next: Achievement | null; loading?: boolean }>()
const emit = defineEmits<{ retry: [] }>()

const others = computed(() => props.achievements.filter((a) => a.id !== props.next?.id))
const earned = computed(() => props.achievements.filter((a) => a.earned).length)
</script>

<template>
  <UiSkeleton v-if="loading && !achievements.length" class="h-90 rounded-xl md-lg:h-54" />

  <section v-else aria-labelledby="achievements-title" class="dash-card @container overflow-hidden animate-card-enter" style="--delay:60ms">
    <div v-if="!achievements.length" role="alert" class="flex flex-wrap items-center justify-between gap-3 p-5">
      <AppText id="achievements-title" size="14" color="neutral-600">Your badges didn't load. They are safe.</AppText>
      <AppButton variant="secondary" size="36" radius="8" text="Try again" @click="emit('retry')" />
    </div>

    <div v-else class="@3xl:flex">
      <!-- Next badge -->
      <div v-if="next" class="next flex items-center gap-5 px-5 py-4 @lg:py-5 @3xl:w-80 @3xl:shrink-0 @3xl:px-6" :style="`--hue:${next.hue}`">
        <PagesDashboardGoalsAchievementMedal :badge="next" large />
        <div class="min-w-0">
          <AppText size="14" weight="medium" color="neutral-600">Next badge</AppText>
          <AppText size="20" weight="semibold" color="brand-ink" class-list="mt-0.5 leading-tight">{{ next.title }}</AppText>
          <AppText size="14" color="neutral-600" class-list="mt-1.5 tabular-nums">{{ next.amount }}</AppText>
        </div>
      </div>

      <!-- The rest -->
      <div class="min-w-0 flex-1 p-5 @3xl:px-6">
        <div class="flex items-baseline justify-between gap-3">
          <h2 id="achievements-title"><AppText size="16" weight="semibold" color="brand-ink">Achievements</AppText></h2>
          <AppText size="14" color="neutral-600" class-list="tabular-nums">{{ earned }} of {{ achievements.length }} earned</AppText>
        </div>
        <ul class="mt-4 flex flex-wrap justify-center gap-x-2 gap-y-4 @lg:gap-y-5">
          <li v-for="a in others" :key="a.id" class="flex w-[calc((100%-1rem)/3)] flex-col items-center text-center @lg:w-auto @lg:flex-1">
            <PagesDashboardGoalsAchievementMedal :badge="a" />
            <AppText size="14" weight="semibold" color="brand-ink" class-list="mt-2 leading-snug">{{ a.title }}</AppText>
            <AppText size="14" color="neutral-600" class-list="mt-0.5 leading-snug tabular-nums">
              <span v-if="a.earned" class="sr-only">Earned: </span>{{ a.amount }}
            </AppText>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* A light wash in the badge's own colour, on both themes. */
.next { background: color-mix(in oklab, oklch(0.7 0.16 var(--hue)) 11%, var(--surface-card)); }
</style>
