import { describe, expect, it } from 'vitest'
import { achievementsOf, nextAchievement } from '~/lib/achievements'

const none = { currentStreak: 0, longestStreak: 0, studyMinutes: 0, conversations: 0, words: 0, goalsDone: 0 }
const badge = (s: Partial<typeof none>, id: string) => achievementsOf({ ...none, ...s }).find((a) => a.id === id)!

describe('achievements', () => {
  it('keeps a streak badge after the streak is broken, but counts today\'s streak for the next one', () => {
    const s = { currentStreak: 2, longestStreak: 9 }
    expect(badge(s, 'week-streak')).toMatchObject({ earned: true, progress: 1, amount: '7 days in a row' })
    expect(badge(s, 'month-streak')).toMatchObject({ earned: false, amount: '2 of 30 days in a row' })
  })

  it('never rounds up to a badge', () => {
    expect(badge({ studyMinutes: 99 * 60 + 59 }, 'dedicated')).toMatchObject({ earned: false, value: 99 })
    expect(badge({ words: 1000 }, 'polyglot')).toMatchObject({ earned: true, amount: '1,000 words' })
  })

  it('points to the closest badge, the first one for a new learner, none when all are earned', () => {
    expect(nextAchievement(achievementsOf(none))?.id).toBe('week-streak')
    expect(nextAchievement(achievementsOf({ ...none, currentStreak: 3, goalsDone: 4 }))?.id).toBe('goal-crusher')
    expect(nextAchievement(achievementsOf({ currentStreak: 30, longestStreak: 30, studyMinutes: 6000, conversations: 100, words: 1000, goalsDone: 5 }))).toBeNull()
  })
})
