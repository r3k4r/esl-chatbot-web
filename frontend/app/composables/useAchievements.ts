import { achievementsOf, nextAchievement } from '~/lib/achievements'

type Metrics = { currentStreak: number; longestStreak: number; totalStudyTimeMinutes: number }

/** The learner's badges on the Goals page. `goalsDone` must count every goal, not a filtered list. */
export function useAchievements(goalsDone: Ref<number>) {
  const totals = ref<{ metrics: Metrics; conversations: number; words: number } | null>(null)
  const loading = ref(true)

  async function fetchAchievements() {
    loading.value = true
    const get = <T>(url: string) => useHttp<T>({ method: 'GET', url, requireAuth: true, showToast: false })
    const [m, s, v] = await Promise.all([
      get<{ data: Metrics }>('/metrics/me'),
      get<{ meta: { total: number } }>('/sessions?limit=1'),
      get<{ meta: { total: number } }>('/vocabulary?limit=1'),
    ])
    // One missing answer would show earned badges as locked, so then nothing is shown.
    const metrics = m.data?.data
    totals.value = m.success && s.success && v.success && metrics
      ? { metrics, conversations: s.data?.meta?.total ?? 0, words: v.data?.meta?.total ?? 0 }
      : null
    loading.value = false
  }

  const achievements = computed(() => {
    if (!totals.value) return []
    const { metrics, conversations, words } = totals.value
    return achievementsOf({
      currentStreak: metrics.currentStreak,
      longestStreak: metrics.longestStreak,
      studyMinutes: metrics.totalStudyTimeMinutes,
      conversations,
      words,
      goalsDone: goalsDone.value,
    })
  })
  const next = computed(() => nextAchievement(achievements.value))

  return { achievements, next, loading, fetchAchievements }
}
