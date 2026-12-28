<script setup lang="ts">
import { GOAL_TYPES } from '~/common/data/goal-types'
import type { GoalStatus, GoalType } from '~/common/model/goal'

// Status tabs with their counts (they replace the old Active / Completed / Total boxes) + type.
defineProps<{ counts: Record<GoalStatus | '', number> }>()
const status = defineModel<GoalStatus | ''>('status', { required: true })
const type = defineModel<GoalType | ''>('type', { required: true })

const STATUSES: { value: GoalStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'PAUSED', label: 'Paused' },
]

// 'ALL' is a sentinel so UiSelect never receives an empty string (Reka UI requirement)
const typeValue = computed({
  get: () => type.value || 'ALL',
  set: (v: string) => { type.value = v === 'ALL' ? '' : v as GoalType },
})
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 animate-card-enter" style="--delay:120ms">
    <div role="group" aria-label="Filter goals by status" class="flex flex-wrap items-center gap-1 rounded-lg border border-border-card bg-surface-card p-1">
      <AppButton
        v-for="s in STATUSES" :key="s.value"
        :variant="status === s.value ? 'primary' : 'secondary'" size="32" radius="8"
        :aria-pressed="status === s.value"
        :text="`${s.label} ${counts[s.value]}`"
        :class-list="`px-3! text-sm! tabular-nums ${status === s.value ? '' : 'border-0! shadow-none! bg-transparent! dark:text-white'}`"
        @click="status = s.value"
      />
    </div>
    <UiSelect v-model="typeValue">
      <UiSelectTrigger aria-label="Goal type" class="h-10.5! min-w-36 rounded-lg border-border-card bg-surface-card font-poppins text-sm">
        <UiSelectValue placeholder="All types" />
      </UiSelectTrigger>
      <UiSelectContent>
        <UiSelectItem value="ALL" class="font-poppins text-sm">All types</UiSelectItem>
        <UiSelectItem v-for="t in GOAL_TYPES" :key="t.value" :value="t.value" class="font-poppins text-sm">{{ t.label }}</UiSelectItem>
      </UiSelectContent>
    </UiSelect>
  </div>
</template>
