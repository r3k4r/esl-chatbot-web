<script setup lang="ts">
import type { AchievementStats } from '~/common/types/achievement-types'
import { buildAchievements, nextAchievement } from '~/lib/achievements'

// The learner's badges, first thing on the Goals page: how many are earned, the one they are
// closest to, then every medal.
const props = defineProps<{ stats: AchievementStats; loading?: boolean }>()

const achievements = computed(() => buildAchievements(props.stats))
const earnedCount = computed(() => achievements.value.filter(a => a.earned).length)
const next = computed(() => nextAchievement(achievements.value))
</script>

<template>
  <section aria-labelledby="achievements-title" class="dash-card relative overflow-hidden p-5 animate-card-enter md:p-6" style="--delay:40ms">
    <!-- Warm light behind the medals -->
    <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_90%_at_15%_0%,rgba(245,158,11,0.16),transparent_70%)]" aria-hidden="true" />

    <div class="relative flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <div>
        <h2 id="achievements-title">
          <AppText size="20" weight="semibold" class-list="font-poppins tracking-tight" style="color:var(--text-heading)">Your badges</AppText>
        </h2>
        <UiSkeleton v-if="loading" class="mt-1.5 h-5 w-32 rounded" />
        <AppText v-else size="15" class-list="mt-1" style="color:var(--text-body)">
          <span class="font-semibold text-brand-primary">{{ earnedCount }}</span> of {{ achievements.length }} earned
        </AppText>
      </div>

      <div v-if="next && !loading" class="w-full md:w-80">
        <div class="flex items-baseline justify-between gap-3">
          <AppText size="14" style="color:var(--text-body)">Next: <span class="font-semibold text-text-heading">{{ next.title }}</span></AppText>
          <AppText size="14" weight="semibold" class-list="tabular-nums" style="color:var(--text-heading)">{{ next.progress }}%</AppText>
        </div>
        <div class="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-well">
          <div class="h-full rounded-full animate-fill-bar"
            :style="`width:${next.progress}%;background:linear-gradient(90deg,${next.colors[0]},${next.colors[1]});--delay:300ms`" />
        </div>
      </div>
    </div>

    <div v-if="loading" class="relative mt-6 grid grid-cols-3 gap-x-3 gap-y-6 lg:grid-cols-6" role="status" aria-label="Loading your badges">
      <div v-for="a in achievements" :key="a.id" class="flex flex-col items-center gap-3">
        <UiSkeleton class="size-20 rounded-full md:size-24" />
        <UiSkeleton class="h-4 w-20 rounded" />
      </div>
    </div>
    <ul v-else class="relative mt-6 grid grid-cols-3 gap-x-3 gap-y-6 lg:grid-cols-6">
      <PagesDashboardGoalsAchievementBadge v-for="(a, i) in achievements" :key="a.id" :achievement="a" :delay="80 + i * 60" />
    </ul>
  </section>
</template>
