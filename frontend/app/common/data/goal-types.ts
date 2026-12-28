import type { GoalType } from '~/common/model/goal'
import type { SvgBasedIconName } from '~/common/types/iconsax-types'

// One entry per goal type. `max` = a realistic ceiling (the API caps every target at 10,000);
// `counts` = what the backend counts towards it (goals.progress.ts), in the teacher's words.
export const GOAL_TYPES: { value: GoalType; label: string; icon: SvgBasedIconName; unit: string; max: number; counts: string }[] = [
  { value: 'VOCABULARY', label: 'Vocabulary', icon: 'Book1', unit: 'words', max: 5000, counts: 'Counts the different words they practise from the day you assign it.' },
  { value: 'SPEAKING', label: 'Speaking', icon: 'Microphone', unit: 'minutes', max: 10000, counts: 'Counts the minutes they speak to the AI tutor.' },
  { value: 'GRAMMAR', label: 'Grammar', icon: 'Candle', unit: 'exercises', max: 1000, counts: 'Not counted automatically. You check the work and mark it as done.' },
  { value: 'CONVERSATION', label: 'Conversation', icon: 'Messages', unit: 'conversations', max: 1000, counts: 'Counts their conversations with the AI tutor, typed or spoken.' },
  { value: 'STUDY_TIME', label: 'Study time', icon: 'Clock', unit: 'minutes', max: 10000, counts: 'Counts the minutes they practise in the app.' },
]

export const goalTypeOf = (type: GoalType) => GOAL_TYPES.find((t) => t.value === type) ?? GOAL_TYPES[0]!
