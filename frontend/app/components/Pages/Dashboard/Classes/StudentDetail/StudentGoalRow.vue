<script setup lang="ts">
import type { Goal } from '~/common/model/goal'
import { goalAmount, goalState } from '~/lib/goals'
import { toneStyle } from '~/lib/progress'

const props = defineProps<{ goal: Goal; canManage: boolean }>()
const emit = defineEmits<{ edit: []; done: []; remove: [] }>()

const isDone = computed(() => props.goal.status === 'COMPLETED')
const state = computed(() => goalState(props.goal))
const progress = computed(() => Math.min(100, Math.round(props.goal.progress)))
const fmt = (iso: string) => new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' })
const detail = computed(() => [
  goalAmount(props.goal),
  isDone.value
    ? props.goal.completedDate && `done ${fmt(props.goal.completedDate)}`
    : props.goal.targetDate ? `due ${fmt(props.goal.targetDate)}` : 'no due date',
  !props.canManage && props.goal.assignedByTutor && `from ${props.goal.assignedByTutor.displayName}`,
].filter(Boolean).join(' · '))
</script>

<template>
  <li class="py-4 first:pt-1 last:pb-0">
    <div class="flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <AppText size="14" weight="medium" class-list="break-words">{{ goal.description }}</AppText>
        <AppText size="13" color="neutral-400" class-list="mt-0.5">{{ detail }}</AppText>
      </div>
      <UiBadge class="shrink-0 rounded-md border-0 text-[12px] font-semibold" :style="toneStyle(state.tone)">{{ state.label }}</UiBadge>
      <UiDropdownMenu v-if="canManage">
        <UiDropdownMenuTrigger as-child>
          <AppButton :aria-label="`Options for ${goal.description}`" variant="ghost" size="28" radius="8" aspect="square" icon="More"
            :icon-config="{ color: 'var(--color-text-muted)', size: 16 }" />
        </UiDropdownMenuTrigger>
        <UiDropdownMenuContent align="end" class="w-40">
          <template v-if="!isDone">
            <UiDropdownMenuItem class="cursor-pointer gap-2 text-[14px]" @click="emit('edit')">
              <AppIconsax name="Edit2" color="currentColor" :size="16" />
              Edit
            </UiDropdownMenuItem>
            <UiDropdownMenuSeparator />
          </template>
          <UiDropdownMenuItem variant="destructive" class="cursor-pointer gap-2 text-[14px]" @click="emit('remove')">
            <AppIconsax name="Trash" color="currentColor" :size="16" />
            Delete
          </UiDropdownMenuItem>
        </UiDropdownMenuContent>
      </UiDropdownMenu>
    </div>

    <div v-if="!isDone" class="mt-3 flex items-center gap-4">
      <AppText v-if="goal.current == null" size="13" color="neutral-400" class-list="min-w-0 flex-1">Not counted automatically: check the work yourself.</AppText>
      <div v-else class="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-well" role="progressbar" :aria-valuenow="progress"
        aria-valuemin="0" aria-valuemax="100" :aria-label="goal.description">
        <div class="h-full rounded-full bg-brand-primary" :style="{ width: `${progress}%` }" />
      </div>
      <AppText v-if="goal.current != null" size="14" weight="medium" class-list="shrink-0 tabular-nums">{{ progress }}%</AppText>
      <AppButton v-if="canManage" variant="secondary" size="32" radius="8" icon="TickCircle" text="Mark as done"
        :icon-config="{ color: 'currentColor', size: 16 }" class-list="shrink-0 text-[14px]" @click="emit('done')" />
    </div>
  </li>
</template>
