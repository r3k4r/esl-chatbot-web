import { describe, it, expect } from 'vitest'
import { buildAchievements, nextAchievement } from '~/lib/achievements'
import type { AchievementStats } from '~/common/types/achievement-types'

const stats = (o: Partial<AchievementStats> = {}): AchievementStats => ({
  currentStreak: 0, longestStreak: 0, studyMinutes: 0, sessions: 0, words: 0, completedGoals: 0, ...o,
})
const badge = (s: AchievementStats, id: string) => buildAchievements(s).find(a => a.id === id)!

describe('achievements', () => {
  it('shows how far along a badge is', () => {
    expect(badge(stats({ words: 250 }), 'polyglot')).toMatchObject({ earned: false, value: 250, target: 1000, progress: 25 })
  })

  it('never shows 100% before the badge is earned', () => {
    expect(badge(stats({ words: 999 }), 'polyglot')).toMatchObject({ earned: false, progress: 99 })
    expect(badge(stats({ words: 1200 }), 'polyglot')).toMatchObject({ earned: true, value: 1000, progress: 100 })
  })

  it('keeps a streak badge after the streak ends', () => {
    const s = stats({ currentStreak: 2, longestStreak: 12 })
    expect(badge(s, 'week-streak').earned).toBe(true)
    // The one still open counts the streak running now
    expect(badge(s, 'month-streak')).toMatchObject({ earned: false, value: 2 })
  })

  it('points at the closest badge that has started', () => {
    expect(nextAchievement(buildAchievements(stats()))).toBeNull()
    expect(nextAchievement(buildAchievements(stats({ sessions: 40, completedGoals: 4 })))?.id).toBe('goal-crusher')
  })
})
