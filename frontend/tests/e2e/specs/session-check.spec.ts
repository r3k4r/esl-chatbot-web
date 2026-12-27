import { test, expect, visit } from '../support/fixtures'

// Refreshing while the API is too busy to say who you are must not sign you out. The Nuxt
// server gets a 429 (`ssrDown`); what the browser then hears decides.
test.describe('refresh while the server gives no answer', () => {
  test('an admin stays on the page they refreshed, with the admin menu', async ({ page, loginAs }) => {
    const mismatches: string[] = []
    page.on('console', (m) => { if (/hydration/i.test(m.text())) mismatches.push(m.text()) })
    await loginAs('admin', { ssrDown: true })
    await visit(page, '/dashboard/users?q=ali')
    await expect(page.locator('aside nav').getByRole('link', { name: 'Users' })).toBeVisible()
    await expect(page).toHaveURL(/\/dashboard\/users\?q=ali$/)
    await expect(page.getByText('Ali Hassan').first()).toBeVisible()
    expect(mismatches).toEqual([])
  })

  test('the first HTML shows no page and no menu, whoever it is for', async ({ page, loginAs }) => {
    await loginAs('tutor', { ssrDown: true })
    const res = await page.request.get('/dashboard/users', { maxRedirects: 0 })
    expect(res.status()).toBe(200)
    const html = await res.text()
    expect(html).toContain('Loading your dashboard')
    expect(html).not.toContain('Main navigation')
  })

  test('admin-only and learner-only pages stay closed to other roles', async ({ page, loginAs }) => {
    await loginAs('tutor', { ssrDown: true })
    await visit(page, '/dashboard/users')
    await expect(page).toHaveURL(/\/dashboard$/)
    await visit(page, '/dashboard/goals')
    await expect(page).toHaveURL(/\/dashboard$/)
  })

  test('a signed-in user on /signin still goes to the dashboard', async ({ page, loginAs }) => {
    await loginAs('student', { ssrDown: true })
    await visit(page, '/signin')
    await expect(page).toHaveURL(/\/dashboard$/)
  })

  test('a deactivated account is signed out once the server answers', async ({ page, loginAs, mockApi, context }) => {
    await loginAs('student', { ssrDown: true })
    await mockApi('GET', '/auth/me', { status: 403, body: { success: false, message: 'Account deactivated' } })
    await visit(page, '/dashboard')
    await expect(page).toHaveURL(/\/signin$/)
    await expect.poll(async () => (await context.cookies()).some((c) => c.name === 'refreshToken')).toBe(false)
  })

  test('when the browser gets no answer either: says so, and Try again opens the page', async ({ page, loginAs }) => {
    let down = true
    await page.route('**/api/v1/auth/me', (route) => down
      ? route.fulfill({ status: 503, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"success":false,"message":"busy"}' })
      : route.fallback())
    await loginAs('admin', { ssrDown: true })
    await visit(page, '/dashboard/users')
    await expect(page.getByText("We can't reach the server")).toBeVisible()
    await expect(page).toHaveURL(/\/dashboard\/users$/)
    down = false
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.locator('aside nav').getByRole('link', { name: 'Users' })).toBeVisible()
  })
})

test('a guest is still sent to sign in', async ({ page }) => {
  await visit(page, '/dashboard')
  await expect(page).toHaveURL(/\/signin$/)
})
