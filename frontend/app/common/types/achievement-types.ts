import type { SvgBasedIconName } from '~/common/types/iconsax-types'

/** What the learner has done so far, counted over everything they ever did. */
export interface AchievementStats {
  currentStreak: number
  longestStreak: number
  studyMinutes: number
  conversations: number
  words: number
  goalsDone: number
}

export interface AchievementBadge {
  id: string
  title: string
  icon: SvgBasedIconName
  /** OKLCH hue of the medal */
  hue: number
  target: number
  /** Reads after the number: "5 of 7 days in a row" */
  unit: string
  count: (s: AchievementStats) => number
  /** The highest count ever reached, for badges whose count can fall again (streaks) */
  best?: (s: AchievementStats) => number
}

export interface Achievement extends AchievementBadge {
  earned: boolean
  value: number
  /** 0 to 1 */
  progress: number
  /** "7 days in a row" once earned, "5 of 7 days in a row" before */
  amount: string
}
