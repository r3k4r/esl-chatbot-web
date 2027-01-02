import { describe, it, expect } from 'vitest'
import { endOfDay, localDay } from '~/lib/dates'

describe('a plan that ends on a chosen day', () => {
  it('lasts until the end of that day where the admin is', () => {
    const end = endOfDay('2027-02-28')
    expect([end.getFullYear(), end.getMonth(), end.getDate(), end.getHours(), end.getMinutes()]).toEqual([2027, 1, 28, 23, 59])
  })

  it('shows the same day again when the dialog is reopened', () => {
    expect(localDay(endOfDay('2027-02-28').toISOString())).toBe('2027-02-28')
    expect(localDay(new Date(2027, 0, 5, 0, 30).toISOString())).toBe('2027-01-05')
  })
})
