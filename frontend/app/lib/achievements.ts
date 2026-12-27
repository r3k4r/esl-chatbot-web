import type { Achievement, AchievementStats } from '~/common/types/achievement-types'

type Rule = Pick<Achievement, 'id' | 'title' | 'icon' | 'colors' | 'target' | 'unit'> & {
  value: (s: AchievementStats) => number
  /** Highest value ever reached, where `value` can go back down (streaks). */
  best?: (s: AchievementStats) => number
}

const RULES: Rule[] = [
  { id: 'week-streak', title: '7-day streak', icon: 'Flash', colors: ['#fb923c', '#ea580c'], target: 7, unit: 'days', value: s => s.currentStreak, best: s => s.longestStreak },
  { id: 'month-streak', title: 'Month warrior', icon: 'Cup', colors: ['#fbbf24', '#d97706'], target: 30, unit: 'days', value: s => s.currentStreak, best: s => s.longestStreak },
  { id: 'chatterbox', title: 'Chatterbox', icon: 'Messages', colors: ['#38bdf8', '#0369a1'], target: 100, unit: 'chats', value: s => s.sessions },
  { id: 'polyglot', title: 'Polyglot', icon: 'Book1', colors: ['#34d399', '#047857'], target: 1000, unit: 'words', value: s => s.words },
  { id: 'dedicated', title: 'Dedication', icon: 'Clock', colors: ['#a78bfa', '#6d28d9'], target: 100, unit: 'hours', value: s => Math.round(s.studyMinutes / 60) },
  { id: 'goal-crusher', title: 'Goal crusher', icon: 'Flag', colors: ['#fb7185', '#be123c'], target: 5, unit: 'goals done', value: s => s.completedGoals },
]

/** Every badge with how far the learner is. A streak badge stays earned after the streak ends. */
export function buildAchievements(stats: AchievementStats): Achievement[] {
  return RULES.map(({ value: read, best, ...rule }) => {
    const now = read(stats)
    const earned = Math.max(now, best?.(stats) ?? 0) >= rule.target
    const value = earned ? rule.target : now
    // Rounded down, so a bar is only ever full on an earned badge.
    return { ...rule, earned, value, progress: Math.floor((value / rule.target) * 100) }
  })
}

/** The badge the learner is closest to, or null when all are earned or nothing has started. */
export function nextAchievement(list: Achievement[]): Achievement | null {
  const open = list.filter(a => !a.earned && a.value > 0)
  return open.length ? open.reduce((top, a) => (a.value / a.target > top.value / top.target ? a : top)) : null
}
