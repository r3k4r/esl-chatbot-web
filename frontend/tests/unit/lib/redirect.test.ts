import { describe, it, expect } from 'vitest'
import { safeRedirect } from '~/lib/redirect'

describe('safeRedirect', () => {
  it('follows pages of this site, with their query', () => {
    expect(safeRedirect('/dashboard/billing?plan=GOLD')).toBe('/dashboard/billing?plan=GOLD')
  })

  it.each([
    '//evil.com', '/\\evil.com', '/\t/evil.com', 'https://evil.com', 'javascript:alert(1)', 'dashboard', '', undefined, null,
    ['/dashboard', '/x'],
  ])('ignores %j', (value) => {
    expect(safeRedirect(value)).toBeNull()
  })
})
