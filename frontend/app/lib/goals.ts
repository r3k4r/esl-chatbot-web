import type { Goal } from '~/common/model/goal'
import { goalTypeOf } from '~/common/data/goal-types'
import { calendarDays, type Tone } from '~/lib/progress'

/** Set by a teacher or admin, not by the student. Only the one who gave it (or an admin) can change it. */
export const isGivenGoal = (g: Goal) => !!g.assignedByTutorId && g.assignedByTutorId !== g.userId

/** "12 of 50 words", or "50 words" when nothing is counted (grammar, finished goals). */
export function goalAmount(g: Goal): string {
  const unit = goalTypeOf(g.type).unit
  const target = g.target.toLocaleString()
  return g.current == null ? `${target} ${unit}` : `${g.current.toLocaleString()} of ${target} ${unit}`
}

/** Where a goal stands, for the teacher who has to check it. */
export function goalState(g: Goal, now = new Date()): { label: string; tone: Tone } {
  if (g.status === 'COMPLETED') return { label: 'Done', tone: 'active' }
  if (g.status === 'CANCELLED') return { label: 'Cancelled', tone: 'inactive' }
  if (g.progress >= 100) return { label: 'Target reached', tone: 'active' }
  if (g.targetDate && calendarDays(now, g.targetDate) < 0) return { label: 'Overdue', tone: 'expired' }
  if (g.status === 'PAUSED') return { label: 'Paused', tone: 'inactive' }
  return { label: 'In progress', tone: 'blocked' }
}
