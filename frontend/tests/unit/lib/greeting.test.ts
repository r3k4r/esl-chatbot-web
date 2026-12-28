import { describe, expect, it } from 'vitest'
import { greetingAt } from '~/lib/greeting'

describe('greetingAt', () => {
  it('follows the time of day, and never says good morning in the middle of the night', () => {
    expect([0, 4, 5, 11, 12, 17, 18, 23].map(greetingAt)).toEqual([
      'Good evening', 'Good evening', 'Good morning', 'Good morning', 'Good afternoon', 'Good afternoon', 'Good evening', 'Good evening',
    ])
  })
})
