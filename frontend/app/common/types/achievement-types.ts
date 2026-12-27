import type { SvgBasedIconName } from '~/common/types/iconsax-types'

/** The learner's own totals that badges are worked out from (there is no badge table). */
export interface AchievementStats {
  currentStreak: number
  longestStreak: number
  studyMinutes: number
  sessions: number
  words: number
  completedGoals: number
}

export interface Achievement {
  id: string
  title: string
  icon: SvgBasedIconName
  /** Medal colours, light to deep. */
  colors: [string, string]
  earned: boolean
  /** How far along, never more than `target`. */
  value: number
  target: number
  unit: string
  /** 0–100 */
  progress: number
}
