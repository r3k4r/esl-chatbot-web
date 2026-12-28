import { test, expect, visit } from '../support/fixtures'

test.beforeEach(async ({ loginAs }) => loginAs('student'))

test.describe('AI chat', () => {
  test('opens on a blank chat, without opening or creating a session', async ({ page }) => {
    let created = false
    page.on('request', (r) => { if (r.url().endsWith('/sessions') && r.method() === 'POST') created = true })
    await visit(page, '/dashboard/chat')
    await expect(page.getByText('Practised café vocabulary.')).toBeVisible()
    await expect(page).not.toHaveURL(/session=/)
    await expect(page.getByText('I would like a large coffee, please.')).toHaveCount(0)
    expect(created).toBe(false)
  })

  test('opens a session from its link with its history', async ({ page }) => {
    await visit(page, '/dashboard/chat?session=sess-1')
    await expect(page.getByText('I would like a large coffee, please.')).toBeVisible()
    await expect(page.getByText('Great order! Would you like milk with that?')).toBeVisible()
  })

  test('the first message of a blank chat creates the session', async ({ page }) => {
    await visit(page, '/dashboard/chat')
    const created = page.waitForRequest((r) => r.url().endsWith('/sessions') && r.method() === 'POST')
    await page.getByPlaceholder('Ask anything in English, or just say hi.').fill('Hello there')
    await page.getByRole('button', { name: 'Send message' }).click()
    expect((await created).postDataJSON()).toEqual({ mode: 'TEXT', topic: null })
    await expect(page).toHaveURL(/session=sess-new/)
  })

  test('sends a message and shows the tutor reply', async ({ page }) => {
    await visit(page, '/dashboard/chat?session=sess-1')
    await expect(page.getByText('I would like a large coffee, please.')).toBeVisible()

    const sent = page.waitForRequest((r) => r.url().endsWith('/sessions/sess-1/messages') && r.method() === 'POST')
    const box = page.getByPlaceholder('Ask anything in English, or just say hi.')
    await box.fill('Can I have it with oat milk?')
    await page.getByRole('button', { name: 'Send message' }).click()

    expect((await sent).postDataJSON()).toEqual({ content: 'Can I have it with oat milk?', type: 'TEXT' })
    await expect(page.getByText('Can I have it with oat milk?')).toBeVisible()
    await expect(page.getByText('[mock AI] Nice sentence! Tell me more.')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('link', { name: '2 words added to your flashcards: oat, perhaps' })).toHaveAttribute('href', '/dashboard/vocab')
    await expect(box).toHaveValue('')
  })

  test('puts the text back when sending fails', async ({ page, mockApi }) => {
    await mockApi('POST', '/sessions/sess-1/messages', { status: 500, body: { success: false, message: 'AI provider unavailable' } })
    await visit(page, '/dashboard/chat?session=sess-1')
    const box = page.getByPlaceholder('Ask anything in English, or just say hi.')
    await box.fill('One more message')
    await page.getByRole('button', { name: 'Send message' }).click()
    await expect(page.getByText('AI provider unavailable')).toBeVisible()
    await expect(box).toHaveValue('One more message')
  })

  // Regression: useHttp used to replace every 429 message with a generic
  // "Too many attempts", hiding the plan's upgrade message.
  test('shows the backend reason when a plan limit is hit', async ({ page, mockApi }) => {
    const reason = 'Daily message limit reached (20). Upgrade to GOLD for more messages.'
    await mockApi('POST', '/sessions/sess-1/messages', { status: 429, body: { success: false, message: reason } })
    await visit(page, '/dashboard/chat?session=sess-1')
    await page.getByPlaceholder('Ask anything in English, or just say hi.').fill('Hello again')
    await page.getByRole('button', { name: 'Send message' }).click()
    await expect(page.getByText(reason)).toBeVisible()
  })

  test('New chat clears the thread without creating a session', async ({ page }) => {
    let created = false
    page.on('request', (r) => { if (r.url().endsWith('/sessions') && r.method() === 'POST') created = true })
    await visit(page, '/dashboard/chat?session=sess-1')
    await expect(page.getByText('I would like a large coffee, please.')).toBeVisible()
    await page.getByRole('button', { name: 'New chat', exact: true }).last().click()
    await expect(page.getByText('I would like a large coffee, please.')).toHaveCount(0)
    await expect(page).not.toHaveURL(/session=/)
    expect(created).toBe(false)
  })

  test('filters the sessions list by search', async ({ page }) => {
    await visit(page, '/dashboard/chat')
    await expect(page.getByText('Practised café vocabulary.')).toBeVisible()
    await page.getByPlaceholder('Search chats').fill('interview')
    await expect(page.getByText('Session ended').first()).toBeVisible()
    await expect(page.getByText('Practised café vocabulary.')).toHaveCount(0)
  })

  test('a chat without an AI name yet falls back to its topic', async ({ page }) => {
    await visit(page, '/dashboard/chat')
    await expect(page.getByText('Ordering Coffee').first()).toBeVisible()
    await expect(page.getByText('Job interview').first()).toBeVisible()
  })

  test('pins, renames and deletes a chat from its menu', async ({ page }) => {
    await visit(page, '/dashboard/chat')

    const pinned = page.waitForRequest((r) => r.url().endsWith('/sessions/sess-1') && r.method() === 'PATCH')
    await page.getByRole('button', { name: 'Options for Ordering Coffee' }).first().click()
    await page.getByRole('menuitem', { name: 'Pin to top' }).click()
    expect((await pinned).postDataJSON()).toEqual({ isPinned: true })
    await expect(page.getByText('Pinned', { exact: true }).first()).toBeVisible()

    const renamed = page.waitForRequest((r) => r.url().endsWith('/sessions/sess-1') && r.method() === 'PATCH')
    await page.getByRole('button', { name: 'Options for Ordering Coffee' }).first().click()
    await page.getByRole('menuitem', { name: 'Rename' }).click()
    const nameBox = page.getByLabel('Chat name').first()
    await nameBox.fill('Café practice')
    await nameBox.press('Enter')
    expect((await renamed).postDataJSON()).toEqual({ title: 'Café practice' })
    await expect(page.getByText('Café practice').first()).toBeVisible()

    const deleted = page.waitForRequest((r) => r.url().endsWith('/sessions/sess-1') && r.method() === 'DELETE')
    await page.getByRole('button', { name: 'Options for Café practice' }).first().click()
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
    await deleted
    await expect(page.getByText('Café practice')).toHaveCount(0)
  })

  test('an ended session offers a new one instead of the composer', async ({ page }) => {
    await visit(page, '/dashboard/chat?session=sess-2')
    await expect(page.getByText('Session complete')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Send message' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'New chat' }).last()).toBeVisible()
  })
})

test.describe('Vocabulary', () => {
  test('shows due cards, stats and the word list', async ({ page }) => {
    await visit(page, '/dashboard/vocab')
    await expect(page.getByRole('heading', { name: 'Vocabulary', level: 1 })).toBeVisible()
    await expect(page.getByText('Mastery breakdown')).toBeVisible()
    await expect(page.getByText('All words')).toBeVisible()
    await expect(page.getByText('candid').first()).toBeVisible()
  })

  test('reviews a flashcard with an SM-2 rating', async ({ page }) => {
    await visit(page, '/dashboard/vocab')
    await page.locator('.flip-front .dash-card').first().click()
    const review = page.waitForRequest((r) => /\/vocabulary\/v\d+\/review$/.test(r.url()))
    await page.getByRole('button', { name: /Good/ }).click()
    expect((await review).postDataJSON()).toEqual({ quality: 3 })
  })

  test('searches the word list (debounced)', async ({ page }) => {
    await visit(page, '/dashboard/vocab')
    const searched = page.waitForRequest((r) => r.url().includes('/vocabulary?') && r.url().includes('search=cand'))
    await page.getByPlaceholder('Search words…').fill('cand')
    await searched
  })
})

test.describe('Goals', () => {
  test('lists goals with live counts', async ({ page }) => {
    await visit(page, '/dashboard/goals')
    await expect(page.getByText('Learn 50 travel words')).toBeVisible()
    await expect(page.getByText('Hold a 5-minute conversation')).toBeVisible()
  })

  test('leaves a goal from the teacher for the teacher to mark as done', async ({ page }) => {
    await visit(page, '/dashboard/goals')
    await expect(page.getByText('12 of 20 words. Your teacher marks it as done.')).toBeVisible()
    await expect(page.getByText('From your teacher, Sarah Miller').first()).toBeVisible()
    // Three goals, but only the student's own one has a menu
    await expect(page.getByRole('button', { name: 'Goal actions' })).toHaveCount(1)
  })

  test('filters by status', async ({ page }) => {
    await visit(page, '/dashboard/goals')
    await expect(page.getByText('1 of 6 earned')).toBeVisible()
    await page.getByRole('button', { name: 'Completed 1' }).click()
    await expect(page.getByText('Hold a 5-minute conversation')).toBeVisible()
    await expect(page.getByText('Learn 50 travel words')).toHaveCount(0)
    // Regression: a filter used to change the counts and lock earned badges again
    await page.getByRole('button', { name: 'Active 2' }).click()
    await expect(page.getByText('1 of 5 goals done')).toBeVisible()
    await expect(page.getByText('1 of 6 earned')).toBeVisible()
  })

  test('creates a goal', async ({ page }) => {
    await visit(page, '/dashboard/goals')
    await page.getByRole('button', { name: 'New goal' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Description').fill('Read one article a day')
    await dialog.getByLabel(/Target/).first().fill('30')
    const created = page.waitForRequest((r) => r.url().endsWith('/goals') && r.method() === 'POST')
    await dialog.getByRole('button', { name: 'Create goal' }).click()
    expect((await created).postDataJSON()).toMatchObject({ description: 'Read one article a day', target: 30 })
  })

  // Regression: closing the dialog used to clear the target before confirmDelete ran.
  test('asks for confirmation, then deletes the goal', async ({ page }) => {
    await visit(page, '/dashboard/goals')
    // The 3-dot trigger has no accessible name (a11y gap), so find it from its card.
    await page.getByText('Learn 50 travel words')
      .locator('xpath=ancestor::*[.//*[@aria-haspopup="menu"]][1]')
      .locator('[aria-haspopup="menu"]').click()
    await page.getByRole('menuitem', { name: /Delete/ }).click()
    await expect(page.getByRole('alertdialog')).toContainText('Delete goal?')
    const deleted = page.waitForRequest((r) => r.url().endsWith('/goals/g1') && r.method() === 'DELETE')
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
    await deleted
  })
})

test.describe('dashboard guide', () => {
  test('a student reads it in Kurdish while the dashboard stays English', async ({ page, loginAs }) => {
    await loginAs('student')
    const seen: string[] = []
    page.on('request', (r) => { if (r.url().endsWith('/guide-seen')) seen.push(r.method()) })
    await visit(page, '/dashboard?tour=1')
    const card = page.locator('.driver-popover')
    await expect(card).toContainText('Welcome to Tutelage AI')

    await card.getByRole('button', { name: 'کوردی' }).click()
    await expect(card).toHaveAttribute('dir', 'rtl')
    await expect(card).toContainText('بەخێربێیت بۆ Tutelage AI')
    await expect(card.getByRole('group', { name: 'Language' })).toHaveCount(1)
    await expect(card.getByRole('button', { name: 'کوردی' })).toHaveAttribute('aria-pressed', 'true')
    expect(seen).toEqual([]) // changing language doesn't end the tour

    await card.getByRole('button', { name: 'دواتر' }).click()
    await expect(card).toContainText('ئەمڕۆ')
    await expect(card.getByRole('group', { name: 'Language' })).toHaveCount(0)
    await expect(page.locator('aside nav').first()).toContainText('Voice Lab')
    await expect(page.locator('[dir="rtl"]')).toHaveCount(1) // only the card
  })

  test('teachers have no language choice', async ({ page, loginAs }) => {
    await loginAs('tutor')
    await visit(page, '/dashboard?tour=1')
    await expect(page.locator('.driver-popover')).toContainText('Welcome to Tutelage AI')
    await expect(page.locator('.guide-languages')).toHaveCount(0)
  })
})
