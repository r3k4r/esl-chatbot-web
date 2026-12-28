import { toast } from 'vue-sonner'
import type { ClassStudentDetail } from '~/common/types/class-types'
import type { AddVocabularyInput } from '~/common/types/vocabulary-types'
import type { AssignedGoalValues } from '~/common/schemas/GoalSchema'
import type { Goal } from '~/common/model/goal'
import { assignGoalToStudent } from '~/composables/useGoals'
import { isGivenGoal } from '~/lib/goals'
import { useAuthStore } from '~~/stores/auth'

/**
 * State for /dashboard/classes/:id/students/:studentId (tutor of the class or admin).
 * The backend refuses everyone else; we send them back to the class's People tab.
 */
export function useClassStudentPage(classId: Ref<string>, studentId: Ref<string>) {
  const { getClass, getClassStudentDetail } = useClasses()
  const { assignVocabulary } = useVocabulary()
  const { setTitle, setTitleFor } = useBreadcrumbs()
  const { goals, error: goalsError, submitting: savingGoal, fetchGoals, updateGoal, deleteGoal } = useGoals(studentId)
  const { isAdmin } = useRole()
  const authStore = useAuthStore()

  const student = ref<ClassStudentDetail | null>(null)
  const className = ref('')
  const loading = ref(true)
  const backTo = computed(() => `/dashboard/classes/${classId.value}?tab=people`)

  async function load() {
    loading.value = true
    const [s, c] = await Promise.all([getClassStudentDetail(classId.value, studentId.value), getClass(classId.value), fetchGoals()])
    loading.value = false
    if (!s.success) {
      toast.error(s.message || 'Could not load this student')
      return navigateTo(c.success ? backTo.value : '/dashboard/classes', { replace: true })
    }
    student.value = (s.data as any)?.data ?? null
    className.value = (c.data as any)?.data?.className ?? ''
  }
  watch(studentId, load, { immediate: true })

  watch(className, n => setTitleFor(`/dashboard/classes/${classId.value}`, n), { immediate: true })
  watch(() => student.value?.displayName || student.value?.username, n => setTitle(n), { immediate: true })

  const name = computed(() => student.value?.displayName || student.value?.username || '')

  const assigningWord = ref(false)
  async function assignWord(input: AddVocabularyInput): Promise<boolean> {
    if (!student.value || assigningWord.value) return false
    assigningWord.value = true
    const res = await assignVocabulary(student.value.userId, input)
    assigningWord.value = false
    if (!res.success) {
      toast.error(res.status === 409 ? res.message || 'They already have that word.' : res.message || 'Could not assign the word')
      return false
    }
    toast.success(`"${input.word}" added to ${name.value}'s vocabulary.`)
    student.value = { ...student.value, vocabTotal: student.value.vocabTotal + 1 }
    return true
  }

  // Only goals from teachers: what the student set for themselves stays theirs.
  const givenGoals = computed(() => goals.value.filter(isGivenGoal))
  // Same rule as the backend: the one who gave the goal, or an admin.
  const canManageGoal = (g: Goal) => isAdmin.value || g.assignedByTutorId === authStore.getUser?.id

  async function saveGoal(values: AssignedGoalValues, goal: Goal | null): Promise<boolean> {
    if (!student.value || savingGoal.value) return false
    const { type, description, target } = values
    const targetDate = values.targetDate ? new Date(values.targetDate).toISOString() : null
    if (goal) return updateGoal(goal.id, { description, target, targetDate, actionPlan: values.actionPlan || null })

    savingGoal.value = true
    const res = await assignGoalToStudent(student.value.userId, {
      type, description, target, targetDate: targetDate ?? undefined, actionPlan: values.actionPlan || undefined,
    })
    savingGoal.value = false
    if (!res.success || !res.data?.data) { toast.error(res.message || 'Could not assign the goal'); return false }
    goals.value.unshift(res.data.data)
    toast.success(`Goal assigned to ${name.value}.`)
    return true
  }
  const finishGoal = (id: string) => updateGoal(id, { status: 'COMPLETED' })

  return {
    student, className, loading, backTo, name, assigningWord, assignWord,
    givenGoals, goalsError, savingGoal, canManageGoal, saveGoal, finishGoal, deleteGoal,
  }
}
