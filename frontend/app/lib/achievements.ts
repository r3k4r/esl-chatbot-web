import { ACHIEVEMENTS } from '~/common/data/achievements'
import type { Achievement, AchievementStats } from '~/common/types/achievement-types'

export function achievementsOf(stats: AchievementStats): Achievement[] {
  return ACHIEVEMENTS.map((b) => {
    const value = b.count(stats)
    const earned = Math.max(value, b.best?.(stats) ?? 0) >= b.target
    const goal = `${b.target.toLocaleString()} ${b.unit}`
    return {
      ...b,
      value,
      earned,
      progress: earned ? 1 : value / b.target,
      amount: earned ? goal : `${value.toLocaleString()} of ${goal}`,
    }
  })
}

/** The badge the learner is closest to; null once they have them all. */
export function nextAchievement(list: Achievement[]): Achievement | null {
  return list.filter((a) => !a.earned).reduce<Achievement | null>((best, a) => (!best || a.progress > best.progress ? a : best), null)
}
