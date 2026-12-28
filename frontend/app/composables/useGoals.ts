import type { Goal, GoalType, GoalStatus, GoalDifficulty } from '~/common/model/goal'

export type { Goal, GoalType, GoalStatus, GoalDifficulty }

export interface CreateGoalInput {
  type: GoalType
  description: string
  target: number
  difficulty?: GoalDifficulty
  targetDate?: string
  actionPlan?: string
  // Tutor/admin only: assign this goal to a student instead of creating it for yourself.
  assignedToUserId?: string
}

/**
 * Assign a goal to a student (tutor/admin). Standalone of the stateful `useGoals`
 * list — used by the class student sheet. POST /goals with `assignedToUserId`.
 * Returns the same uniform shape as useHttp.
 */
export function assignGoalToStudent(studentId: string, input: CreateGoalInput) {
  return useHttp<{ success: boolean; message: string; data: Goal }>({
    method: 'POST',
    url: '/goals',
    body: { ...input, assignedToUserId: studentId },
    requireAuth: true,
  })
}

export interface UpdateGoalInput {
  description?: string
  target?: number
  difficulty?: GoalDifficulty | null
  status?: GoalStatus
  progress?: number
  targetDate?: string | null
  actionPlan?: string | null
}

/** The caller's own goals, or with `studentId` the goals of a student in their class (tutor/admin). */
export function useGoals(studentId?: Ref<string>) {
  const goals = ref<Goal[]>([])
  const total = ref(0)
  const loading = ref(false)
  const submitting = ref(false)
  const error = ref<string | null>(null)

  // ── Filters (in the browser, so the counts and badges always see every goal) ────────────────────────────────────────────────────────────────
  const filterStatus = ref<GoalStatus | ''>('')
  const filterType = ref<GoalType | ''>('')

  // ── Fetch list ─────────────────────────────────────────────────────────────
  async function fetchGoals() {
    loading.value = true
    error.value = null
    const params = new URLSearchParams({ limit: '100' })
    if (studentId) params.set('studentId', studentId.value)

    const res = await useHttp<{ success: boolean; message: string; data: Goal[] }>({
      method: 'GET',
      url: `/goals?${params.toString()}`,
      requireAuth: true,
      showToast: false,
    })
    if (res.success && res.data?.data) {
      goals.value = res.data.data
      total.value = goals.value.length
    } else {
      error.value = res.data?.message ?? res.message ?? 'Failed to load goals'
    }
    loading.value = false
  }

  // ── Create ─────────────────────────────────────────────────────────────────
  async function createGoal(input: CreateGoalInput): Promise<boolean> {
    submitting.value = true
    const res = await useHttp<{ success: boolean; message: string; data: Goal }>({
      method: 'POST',
      url: '/goals',
      body: input,
      requireAuth: true,
      showToast: true,
    })
    submitting.value = false
    if (res.success && res.data?.data) {
      goals.value.unshift(res.data.data)
      total.value++
      return true
    }
    return false
  }

  // ── Update ─────────────────────────────────────────────────────────────────
  async function updateGoal(id: string, input: UpdateGoalInput): Promise<boolean> {
    submitting.value = true
    const res = await useHttp<{ success: boolean; message: string; data: Goal }>({
      method: 'PATCH',
      url: `/goals/${id}`,
      body: input,
      requireAuth: true,
      showToast: true,
    })
    submitting.value = false
    if (res.success && res.data?.data) {
      const idx = goals.value.findIndex((g) => g.id === id)
      if (idx !== -1) goals.value[idx] = res.data.data
      return true
    }
    return false
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  async function deleteGoal(id: string): Promise<boolean> {
    const res = await useHttp<{ success: boolean; message: string; data: null }>({
      method: 'DELETE',
      url: `/goals/${id}`,
      requireAuth: true,
      showToast: true,
    })
    if (res.success) {
      goals.value = goals.value.filter((g) => g.id !== id)
      total.value--
      return true
    }
    return false
  }

  const ofType = computed(() => goals.value.filter((g) => !filterType.value || g.type === filterType.value))
  const shownGoals = computed(() => ofType.value.filter((g) => !filterStatus.value || g.status === filterStatus.value))
  const statusCounts = computed(() => {
    const counts: Record<GoalStatus | '', number> = { '': ofType.value.length, ACTIVE: 0, COMPLETED: 0, PAUSED: 0, CANCELLED: 0 }
    for (const g of ofType.value) counts[g.status]++
    return counts
  })

  return {
    goals,
    shownGoals,
    statusCounts,
    total,
    loading,
    submitting,
    error,
    filterStatus,
    filterType,
    fetchGoals,
    createGoal,
    updateGoal,
    deleteGoal,
  }
}
