import { test, expect, visit } from '../support/fixtures'
import { announcements } from '../../fixtures/api'
import { expectNoHorizontalOverflow, isPhone } from '../support/layout'

const LONG = Array.from({ length: 40 }, (_, i) => `Line ${i + 1}: read this before the lesson.`).join('\n') + '\nThe very last line.'

for (const persona of ['student', 'tutor'] as const) {
  test(`a ${persona} can scroll to the end of a long announcement`, async ({ page, loginAs, mockApi }) => {
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 650 })
    await loginAs(persona)
    await mockApi('GET', '/classes/c1/announcements', {
      body: { success: true, message: 'OK', data: [{ ...announcements[0]!, content: LONG }], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } },
    })
    await visit(page, '/dashboard/classes/c1?tab=announcements')
    const comments = page.getByRole('button', { name: /class comment/ })
    await comments.scrollIntoViewIfNeeded()
    await expect(comments).toBeInViewport()
    // Nothing is cut off inside the tabs card (overflow: hidden can still be scrolled by script)
    const hidden = await comments.evaluate((el) => {
      let card = el.closest('.dash-card') as HTMLElement
      while (card.parentElement?.closest('.dash-card')) card = card.parentElement.closest('.dash-card') as HTMLElement
      return card.scrollHeight - card.clientHeight
    })
    expect(hidden).toBeLessThanOrEqual(1)
  })
}

for (const language of ['en', 'ku'] as const) {
  test(`the language list opens inside the screen (${language})`, async ({ page }) => {
    await visit(page, '/')
    const open = async () => {
      if (await page.getByRole('button', { name: 'Toggle menu' }).isVisible()) await page.getByRole('button', { name: 'Toggle menu' }).click()
      await page.getByRole('button', { name: 'Select language' }).filter({ visible: true }).click()
    }
    if (language === 'ku') {
      await open()
      await page.getByRole('option', { name: /کوردی/ }).click()
      await visit(page, '/')
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    }
    await open()
    for (const name of [/English/, /کوردی/]) await expect(page.getByRole('option', { name })).toBeInViewport({ ratio: 1 })
  })
}

test('"How it works" fits a laptop: the pinned timeline only on tall screens', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 1024, 'desktop only')
  await page.setViewportSize({ width: 1366, height: 650 })
  await visit(page, '/')
  await expect(page.locator('#how .sticky')).toHaveCount(0)
  await expect(page.locator('#how ol > li')).toHaveCount(6)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.locator('#how .sticky')).toHaveCount(1)
})

test('guests are asked to log in first, with sign-up second', async ({ page }) => {
  if (isPhone(page)) await page.setViewportSize({ width: 360, height: 740 })
  await visit(page, '/')
  await expectNoHorizontalOverflow(page)
  await expect(page.locator('header').getByRole('link', { name: 'Log in' }).filter({ visible: true })).toHaveAttribute('href', '/signin')
  for (const scope of [page.locator('main, body').first().locator('section').first(), page.locator('#cta')]) {
    const links = scope.locator('a[href="/signin"], a[href="/signup"]')
    await expect(links).toHaveText([/Log in/, /Sign up free/])
  }
})

test('signed-in visitors get their dashboard instead', async ({ page, loginAs }) => {
  await loginAs('student')
  await visit(page, '/')
  await expect(page.locator('#cta a[href="/dashboard"]')).toBeVisible()
  await expect(page.locator('#cta a[href="/signup"], header a[href="/signup"]')).toHaveCount(0)
})

test('Billing sits at the bottom of the menu, for students only', async ({ page, loginAs }) => {
  await loginAs('free')
  await visit(page, '/dashboard')
  if (isPhone(page)) await page.getByRole('button', { name: 'Open menu' }).click()
  const billing = page.locator('aside').getByRole('link', { name: 'Billing' })
  await expect(billing).toBeInViewport()
  const box = (await billing.boundingBox())!
  expect(page.viewportSize()!.height - (box.y + box.height)).toBeLessThan(30)
})
