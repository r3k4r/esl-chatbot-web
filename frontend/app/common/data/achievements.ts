import type { AchievementBadge } from '~/common/types/achievement-types'

export const ACHIEVEMENTS: AchievementBadge[] = [
  { id: 'week-streak', title: '7-day streak', icon: 'Flash', hue: 60, target: 7, unit: 'days in a row', count: (s) => s.currentStreak, best: (s) => s.longestStreak },
  { id: 'month-streak', title: 'Month warrior', icon: 'Cup', hue: 22, target: 30, unit: 'days in a row', count: (s) => s.currentStreak, best: (s) => s.longestStreak },
  { id: 'chatterbox', title: 'Chatterbox', icon: 'Messages', hue: 200, target: 100, unit: 'conversations', count: (s) => s.conversations },
  { id: 'polyglot', title: 'Polyglot', icon: 'Book1', hue: 262, target: 1000, unit: 'words', count: (s) => s.words },
  { id: 'dedicated', title: 'Dedication', icon: 'Clock', hue: 305, target: 100, unit: 'study hours', count: (s) => Math.floor(s.studyMinutes / 60) },
  { id: 'goal-crusher', title: 'Goal crusher', icon: 'Flag', hue: 152, target: 5, unit: 'goals done', count: (s) => s.goalsDone },
]
