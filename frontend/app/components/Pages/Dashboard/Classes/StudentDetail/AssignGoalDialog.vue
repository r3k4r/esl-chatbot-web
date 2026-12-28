<script setup lang="ts">
import { GOAL_TYPES, goalTypeOf } from '~/common/data/goal-types'
import { assignedGoalSchema, type AssignedGoalValues } from '~/common/schemas/GoalSchema'
import type { Goal } from '~/common/model/goal'

// The teacher's own form for a student's goal (students set theirs with Goals/GoalFormModal).
// The type stays fixed once assigned: it decides what is counted.
const props = defineProps<{ open: boolean; studentName: string; goal: Goal | null; submitting: boolean }>()
const emit = defineEmits<{ 'update:open': [value: boolean]; submit: [values: AssignedGoalValues] }>()

const empty = (): AssignedGoalValues => ({ type: 'VOCABULARY', description: '', target: 20, targetDate: '', actionPlan: '' })
const formData = ref(empty())
const type = computed(() => goalTypeOf(formData.value.type))

watch(() => props.open, (open) => {
  if (!open) return
  const g = props.goal
  formData.value = g
    ? { type: g.type, description: g.description, target: g.target, targetDate: g.targetDate?.slice(0, 10) ?? '', actionPlan: g.actionPlan ?? '' }
    : empty()
})

function submit() { if (!props.submitting) emit('submit', assignedGoalSchema.parse(formData.value)) }
</script>

<template>
  <UiDialog :open="open" @update:open="emit('update:open', $event)">
    <UiDialogContent class="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
      <UiDialogHeader class="border-b border-border-inner px-6 py-4 text-start">
        <UiDialogTitle class="text-[17px]">{{ goal ? `Edit ${studentName}'s goal` : `Assign a goal to ${studentName}` }}</UiDialogTitle>
        <UiDialogDescription class="text-[14px]">
          {{ goal ? 'The student sees the change right away.' : 'The student gets a notification. Only you can mark this goal as done.' }}
        </UiDialogDescription>
      </UiDialogHeader>

      <Form :schema="assignedGoalSchema" :form-data="formData" class="min-h-0 space-y-4 overflow-y-auto p-6" @submit="submit">
        <template #default="{ errors }">
          <div class="space-y-1.5">
            <FormLabel for-id="assigned-goal-type" label="What should they work on?" />
            <UiSelect v-model="formData.type" :disabled="!!goal">
              <UiSelectTrigger id="assigned-goal-type" class="h-10 w-full text-[14px]"><UiSelectValue /></UiSelectTrigger>
              <UiSelectContent>
                <UiSelectItem v-for="t in GOAL_TYPES" :key="t.value" :value="t.value" class="text-[14px]">{{ t.label }}</UiSelectItem>
              </UiSelectContent>
            </UiSelect>
            <AppText size="14" color="neutral-400">{{ type.counts }}</AppText>
          </div>

          <FormInput id="assigned-goal-description" v-model="formData.description" label="Goal" required
            placeholder="e.g. Practise the Unit 3 words before the test" :error="errors.description" />

          <div class="grid gap-4 xs:grid-cols-2">
            <FormInput id="assigned-goal-target" v-model="formData.target" type="number" :label="`How many ${type.unit}?`" required
              :error="errors.target" />
            <FormDateInput id="assigned-goal-date" v-model="formData.targetDate" label="Finish by (optional)" placeholder="No date"
              :min-date="new Date()" :error="errors.targetDate" />
          </div>

          <div class="space-y-1">
            <FormLabel for-id="assigned-goal-note" label="Note for the student (optional)" />
            <UiTextarea id="assigned-goal-note" v-model="formData.actionPlan" rows="3" maxlength="1000"
              placeholder="e.g. Ten words a day is enough." class="resize-none text-[14px] leading-6" />
            <FormError :error="errors.actionPlan" />
          </div>

          <UiDialogFooter class="flex-row gap-2 pt-2">
            <UiDialogClose as-child>
              <AppButton variant="secondary" size="40" radius="8" text="Cancel" class="flex-1" />
            </UiDialogClose>
            <AppButton type="submit" variant="primary" size="40" radius="8" :icon="goal ? 'Edit2' : 'Flag'"
              :icon-config="{ color: 'white', size: 16 }" :text="goal ? 'Save changes' : 'Assign goal'" class="flex-1" :loading="submitting" />
          </UiDialogFooter>
        </template>
      </Form>
    </UiDialogContent>
  </UiDialog>
</template>
