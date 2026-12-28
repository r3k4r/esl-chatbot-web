import { z } from 'zod'
import { goalTypeOf } from '~/common/data/goal-types'

// A goal a teacher gives to a student.
export const assignedGoalSchema = z.object({
  type: z.enum(['VOCABULARY', 'SPEAKING', 'GRAMMAR', 'CONVERSATION', 'STUDY_TIME']),
  description: z.string().trim().min(3, 'Say what the student should do').max(500, 'Must be at most 500 characters'),
  target: z.coerce.number('Enter a number').int('Enter a whole number').min(1, 'Must be at least 1'),
  targetDate: z.string().nullish(),
  actionPlan: z.string().trim().max(1000, 'Must be at most 1000 characters'),
}).superRefine((v, ctx) => {
  const { max, unit } = goalTypeOf(v.type)
  if (v.target > max) ctx.addIssue({ code: 'custom', path: ['target'], message: `Must be at most ${max.toLocaleString()} ${unit}` })
})
export type AssignedGoalValues = z.infer<typeof assignedGoalSchema>
