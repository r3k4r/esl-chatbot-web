<script setup lang="ts">
// Learner home: the welcome hero (next step, today's goal, streak) and four stat cards on
// top, then Skills · This week · Vocabulary, then recent chats, 12 weeks, class work and goals.
// Cards in a row stretch to the same height so each row lines up.
const ROW = 'grid grid-cols-1 gap-5 md-lg:grid-cols-2 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,0.85fr)]'
const { data, loading, error, fetchOverview, nextStep, stats } = useDashboardOverview()
onMounted(fetchOverview)
</script>

<template>
  <div class="h-full overflow-y-auto page-padding md:p-6">
    <div class="space-y-5">
      <BlockLoadError
        v-if="error"
        title="We couldn't load your dashboard"
        :detail="error"
        :retrying="loading"
        @retry="fetchOverview"
      />

      <template v-else-if="data && nextStep">
        <PagesDashboardOverviewGreetingHero data-guide="student-hero" class="animate-card-enter" :today="data.today" :next="nextStep" :vocab-due="data.vocab.due" />

        <div class="grid grid-cols-2 gap-5 md-lg:grid-cols-4" data-guide="student-stats">
          <PagesDashboardOverviewStatCard
            v-for="(s, i) in stats" :key="s.label" :stat="s"
            class="animate-card-enter" :style="`--delay:${60 + i * 50}ms`"
          />
        </div>

        <div :class="ROW">
          <PagesDashboardOverviewLearnerSkills data-guide="student-skills" :skills="data.skills" />
          <PagesDashboardOverviewLearnerWeek :week="data.week" :daily-goal-minutes="data.today.dailyGoalMinutes" :today-date="data.today.date" />
          <PagesDashboardOverviewLearnerVocab class="md-lg:max-xl:col-span-2" :vocab="data.vocab" />
        </div>
        <div :class="ROW">
          <PagesDashboardOverviewRecentChats :chats="data.recentChats" />
          <PagesDashboardOverviewLearnerActivity :activity="data.activity" :daily-goal-minutes="data.today.dailyGoalMinutes" />
          <PagesDashboardOverviewLearnerTasks v-if="data.tasks.length" :tasks="data.tasks" />
          <!-- With class work, goals get their own row below; without it they take its place -->
          <PagesDashboardOverviewLearnerGoals :class="data.tasks.length ? 'xl:col-span-full' : 'md-lg:max-xl:col-span-2'" :goals="data.goals" />
        </div>
      </template>

      <template v-else>
        <UiSkeleton class="h-56 rounded-xl" />
        <div class="grid grid-cols-2 gap-5 md-lg:grid-cols-4">
          <UiSkeleton v-for="n in 4" :key="n" class="h-36 rounded-xl" />
        </div>
        <div :class="ROW">
          <UiSkeleton class="h-80 rounded-xl" />
          <UiSkeleton class="h-80 rounded-xl" />
          <UiSkeleton class="h-80 rounded-xl md-lg:max-xl:col-span-2" />
        </div>
      </template>
    </div>
  </div>
</template>
