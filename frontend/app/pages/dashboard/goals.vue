<script setup lang="ts">
import type { Goal, GoalStatus } from '~/common/model/goal'
import type { CreateGoalInput, UpdateGoalInput } from '~/composables/useGoals'

definePageMeta({ layout: 'dashboard', requiresAuth: true, learnerOnly: true })
useSeo({ title: 'Goals', noindex: true })

const {
  goals, shownGoals, statusCounts, loading, submitting, error,
  fetchGoals, createGoal, updateGoal, deleteGoal,
  filterStatus, filterType,
} = useGoals()

const { achievements, next, loading: loadingBadges, fetchAchievements } = useAchievements(
  computed(() => goals.value.filter((g) => g.status === 'COMPLETED').length),
)

const load = () => Promise.all([fetchGoals(), fetchAchievements()])
onMounted(load)

const modalOpen = ref(false)
const editingGoal = ref<Goal | null>(null)
// The open flag and the target are separate on purpose: UiAlertDialogAction closes the
// dialog (update:open=false) BEFORE its @click runs, so a target tied to `open` would
// already be gone by the time confirmDelete reads it — goals were never deleted.
const deleteOpen = ref(false)
const deleteTarget = ref<string | null>(null)
function askDelete(id: string) { deleteTarget.value = id; deleteOpen.value = true }

function openCreate() { editingGoal.value = null; modalOpen.value = true }
function openEdit(goal: Goal) { editingGoal.value = goal; modalOpen.value = true }
async function handleCreate(input: CreateGoalInput) { if (await createGoal(input)) modalOpen.value = false }
async function handleUpdate(id: string, input: UpdateGoalInput) { if (await updateGoal(id, input)) modalOpen.value = false }
async function confirmDelete() { if (deleteTarget.value) { await deleteGoal(deleteTarget.value); deleteTarget.value = null } }
async function handleStatusChange(id: string, status: GoalStatus) { await updateGoal(id, { status }) }

const emptyMessage = computed(() =>
  filterStatus.value || filterType.value
    ? 'No goals match the current filters.'
    : 'Set your first learning goal to start tracking progress.'
)
</script>

<template>
  <div class="h-full overflow-y-auto page-padding space-y-6">

    <!-- Header -->
    <div class="flex items-start justify-between gap-4 animate-card-enter" style="--delay:0ms">
      <div>
        <AppText size="30" weight="semibold" color="brand-ink" class-list="tracking-tight font-poppins dark:text-white!">Goals</AppText>
        <AppText size="14" color="neutral-400" class-list="mt-1 font-poppins">Targets you set. Progress we measure.</AppText>
      </div>
      <AppButton variant="primary" size="38" radius="8" icon="Add" :icon-config="{ color: 'white' }" text="New goal" @click="openCreate" />
    </div>

    <PagesDashboardGoalsAchievementGrid 
      :achievements="error ? [] : achievements" :next="next"
      :loading="loading || loadingBadges" @retry="load"
    />

    <PagesDashboardGoalsGoalFilters v-model:status="filterStatus" v-model:type="filterType" :counts="statusCounts" />

    <!-- Loading skeletons -->
    <div v-if="loading" class="grid md:grid-cols-2 gap-4">
      <UiSkeleton v-for="n in 4" :key="n" class="h-48 rounded-2xl" />
    </div>

    <!-- Goal cards -->
    <template v-else-if="shownGoals.length">
      <div class="grid md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
        <PagesDashboardGoalsGoalCard
          v-for="(goal, i) in shownGoals"
          :key="goal.id"
          :goal="goal"
          :delay="80 + i * 60"
          @edit="openEdit"
          @delete="askDelete"
          @update-status="handleStatusChange"
        />
      </div>
    </template>

    <!-- Empty state -->
    <template v-else>
      <UiEmpty class="dash-card py-16 animate-card-enter" style="--delay:80ms">
        <UiEmptyMedia>
          <div class="w-14 h-14 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center">
            <AppIconsax name="Flag" color="var(--color-brand-primary)" :size="22" />
          </div>
        </UiEmptyMedia>
        <UiEmptyContent>
          <UiEmptyTitle class="font-poppins">No goals yet</UiEmptyTitle>
          <UiEmptyDescription class="font-poppins">{{ emptyMessage }}</UiEmptyDescription>
          <AppButton
            v-if="!filterStatus && !filterType"
            variant="primary" size="36" radius="8"
            icon="Add" :icon-config="{ color: 'white' }"
            text="Create first goal" class="mt-2"
            @click="openCreate"
          />
        </UiEmptyContent>
      </UiEmpty>
    </template>

  </div>

  <!-- Create / Edit modal -->
  <PagesDashboardGoalsGoalFormModal
    v-model:open="modalOpen"
    :submitting="submitting"
    :edit-goal="editingGoal"
    @create="handleCreate"
    @update="handleUpdate"
  />

  <!-- Delete confirmation -->
  <UiAlertDialog v-model:open="deleteOpen">
    <UiAlertDialogContent>
      <UiAlertDialogHeader>
        <UiAlertDialogTitle class="font-poppins">Delete goal?</UiAlertDialogTitle>
        <UiAlertDialogDescription class="font-poppins">This action cannot be undone.</UiAlertDialogDescription>
      </UiAlertDialogHeader>
      <UiAlertDialogFooter>
        <UiAlertDialogCancel class="font-poppins">Cancel</UiAlertDialogCancel>
        <UiAlertDialogAction class="bg-red-500 hover:bg-red-600 font-poppins" @click="confirmDelete">Delete</UiAlertDialogAction>
      </UiAlertDialogFooter>
    </UiAlertDialogContent>
  </UiAlertDialog>
</template>
