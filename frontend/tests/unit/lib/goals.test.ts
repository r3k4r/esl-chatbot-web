import { describe, expect, it } from 'vitest'
import type { Goal } from '~/common/model/goal'
import { assignedGoalSchema } from '~/common/schemas/GoalSchema'
import { goalAmount, goalState, isGivenGoal } from '~/lib/goals'

const NOW = new Date(2026, 5, 15, 12)
const goal = (g: Partial<Goal>) => ({
  userId: 'student', assignedByTutorId: 'tutor', type: 'VOCABULARY', target: 20, status: 'ACTIVE', progress: 60, current: 12, targetDate: null, ...g,
}) as Goal

describe('goals', () => {
  it('only counts a goal as given when someone else set it', () => {
    expect(isGivenGoal(goal({}))).toBe(true)
    expect(isGivenGoal(goal({ assignedByTutorId: null }))).toBe(false)
    expect(isGivenGoal(goal({ assignedByTutorId: 'student' }))).toBe(false)
  })

  it('says how much is done, or only the target when nothing is counted', () => {
    expect(goalAmount(goal({}))).toBe('12 of 20 words')
    expect(goalAmount(goal({ type: 'GRAMMAR', current: null }))).toBe('20 exercises')
  })

  it('is overdue only after its day has passed, and never once reached or done', () => {
    const today = new Date(2026, 5, 15).toISOString()
    const past = new Date(2026, 5, 14).toISOString()
    expect(goalState(goal({ targetDate: today }), NOW).label).toBe('In progress')
    expect(goalState(goal({ targetDate: past }), NOW).label).toBe('Overdue')
    expect(goalState(goal({ targetDate: past, progress: 100 }), NOW).label).toBe('Target reached')
    expect(goalState(goal({ targetDate: past, status: 'COMPLETED' }), NOW).label).toBe('Done')
  })

  it('checks the target against the goal type', () => {
    const base = { type: 'GRAMMAR', description: 'Unit 3', targetDate: '', actionPlan: '' }
    expect(assignedGoalSchema.parse({ ...base, target: '30' }).target).toBe(30)
    for (const target of ['', '0', '2.5', '1001']) expect(assignedGoalSchema.safeParse({ ...base, target }).success, target).toBe(false)
  })
})
