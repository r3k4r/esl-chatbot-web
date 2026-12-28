<script setup lang="ts">
import type { Goal } from '~/common/model/goal'
import { goalAmount } from '~/lib/goals'

// Goals teachers gave this student. The student can't close them: the teacher checks the
// progress here and marks each one as done.
const props = defineProps<{ goals: Goal[]; error: string | null; studentName: string; canManage: (goal: Goal) => boolean }>()
const emit = defineEmits<{ edit: [goal: Goal]; done: [id: string]; remove: [id: string] }>()

// `open` is separate from the target: the alert's action closes it before its click runs.
const open = ref(false)
const asking = ref<{ goal: Goal; action: 'done' | 'remove' } | null>(null)
function ask(goal: Goal, action: 'done' | 'remove') { asking.value = { goal, action }; open.value = true }
function confirm() {
  if (!asking.value) return
  const { goal, action } = asking.value
  if (action === 'done') emit('done', goal.id)
  else emit('remove', goal.id)
}

const sorted = computed(() => [...props.goals].sort((a, b) => Number(a.status === 'COMPLETED') - Number(b.status === 'COMPLETED')))
</script>

<template>
  <section aria-labelledby="student-goals" class="dash-card p-5 md:p-6">
    <AppText id="student-goals" size="16" weight="semibold">Assigned goals</AppText>
    <AppText v-if="error" size="14" color="error" class-list="mt-3">{{ error }}</AppText>
    <AppText v-else-if="!goals.length" size="14" color="neutral-400" class-list="mt-3">
      No goals yet. Assign one to follow {{ studentName }}'s progress here.
    </AppText>
    <ul v-else class="mt-3 divide-y divide-border-inner">
      <PagesDashboardClassesStudentDetailStudentGoalRow v-for="g in sorted" :key="g.id" :goal="g" :can-manage="canManage(g)"
        @edit="emit('edit', g)" @done="ask(g, 'done')" @remove="ask(g, 'remove')" />
    </ul>

    <UiAlertDialog v-model:open="open">
      <UiAlertDialogContent v-if="asking">
        <UiAlertDialogHeader>
          <UiAlertDialogTitle>{{ asking.action === 'done' ? 'Mark this goal as done?' : 'Delete this goal?' }}</UiAlertDialogTitle>
          <UiAlertDialogDescription class="text-[14px]">
            <template v-if="asking.action === 'done'">
              <template v-if="asking.goal.current != null">{{ studentName }} has done {{ goalAmount(asking.goal) }}. </template>They will be told it is done, and you can't reopen it.
            </template>
            <template v-else>It also disappears from {{ studentName }}'s goals. This can't be undone.</template>
          </UiAlertDialogDescription>
        </UiAlertDialogHeader>
        <UiAlertDialogFooter>
          <UiAlertDialogCancel>Cancel</UiAlertDialogCancel>
          <UiAlertDialogAction class="text-white" :class="asking.action === 'remove' && 'bg-destructive hover:bg-destructive/90'" @click="confirm">
            {{ asking.action === 'done' ? 'Mark as done' : 'Delete' }}
          </UiAlertDialogAction>
        </UiAlertDialogFooter>
      </UiAlertDialogContent>
    </UiAlertDialog>
  </section>
</template>
