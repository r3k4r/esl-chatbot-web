import { describe, it, expect, afterEach, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import SubscriptionPanel from '~/components/Pages/Dashboard/Settings/SubscriptionPanel.vue'
import PaymentHistory from '~/components/Pages/Dashboard/Settings/PaymentHistory.vue'
import BillingPage from '~/pages/dashboard/billing.vue'
import { mockFetch, ok, fail, type MockRoutes } from '../helpers/fetch-mock'

const mockApi = (overrides: MockRoutes = {}) => mockFetch(routes(overrides), useRuntimeConfig().public.baseUrl as string)
const plan = (overrides: object = {}) => ({
  plan: 'FREE', status: 'ACTIVE', currentPeriodEnd: null, paymentProvider: null, externalSubscriptionId: null, ...overrides,
})
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString()
const routes = (overrides: MockRoutes = {}): MockRoutes => ({
  'GET /users/me/subscription': ok(plan({ plan: 'GOLD', paymentProvider: 'FIB', currentPeriodEnd: inDays(10) })),
  'GET /subscriptions/fib/pending': ok(null),
  'GET /subscriptions/fib/payments': ok([]),
  ...overrides,
})
const shows = (w: Awaited<ReturnType<typeof mountSuspended>>, text: string) => vi.waitFor(() => expect(w.text()).toContain(text))
const retry = (w: Awaited<ReturnType<typeof mountSuspended>>) => w.findAll('button').find((b) => b.text().includes('Try again'))!

afterEach(() => vi.unstubAllGlobals())

describe('buying a plan from Billing', () => {
  const canBuy = async (subscription: object) => {
    mockApi()
    const w = await mountSuspended(SubscriptionPanel, { props: { subscription: subscription as never } })
    return w.text().includes('Choose your plan') || w.text().includes('25,000')
  }

  it('is possible on Free and after a cash plan ended, even if "cash" is still on the record', async () => {
    expect(await canBuy(plan({ paymentProvider: 'CASH' }))).toBe(true)
    expect(await canBuy(plan({ plan: 'GOLD', paymentProvider: 'CASH', currentPeriodEnd: inDays(-1) }))).toBe(true)
  })

  it('is not offered while a cash plan runs', async () => {
    expect(await canBuy(plan({ plan: 'GOLD', paymentProvider: 'CASH', currentPeriodEnd: inDays(10) }))).toBe(false)
    expect(await canBuy(plan({ plan: 'GOLD', paymentProvider: 'CASH', currentPeriodEnd: null }))).toBe(false)
  })
})

describe('the date on the current plan', () => {
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-IQ', { year: 'numeric', month: 'short', day: 'numeric' })
  const panel = async (subscription: object) => {
    mockApi()
    return (await mountSuspended(SubscriptionPanel, { props: { subscription: plan({ plan: 'GOLD', ...subscription }) as never } })).text()
  }

  it('is the next payment, and also says how long the plan lasts when carried-over days make that later', async () => {
    const text = await panel({ paymentProvider: 'FIB', nextChargeAt: inDays(30), currentPeriodEnd: inDays(38) })
    expect(text).toContain(`Next payment${day(inDays(30))}`)
    expect(text).toContain(`Your plan is active until ${day(inDays(38))}`)
  })

  it('is not written twice when the plan ends that same day', async () => {
    const text = await panel({ paymentProvider: 'FIB', nextChargeAt: inDays(30), currentPeriodEnd: inDays(30) })
    expect(text).toContain(`Next payment${day(inDays(30))}`)
    expect(text).not.toContain('Your plan is active until')
  })

  it('never announces a payment when none is coming', async () => {
    for (const subscription of [
      { paymentProvider: 'CASH', nextChargeAt: null },
      { paymentProvider: null, nextChargeAt: null, cancelAtPeriodEnd: true },
      { paymentProvider: 'FIB' }, // the server doesn't know FIB's date yet
    ]) {
      const text = await panel({ ...subscription, currentPeriodEnd: inDays(20) })
      expect(text).not.toContain('Next payment')
      expect(text).toContain(`Renews / expires${day(inDays(20))}`)
    }
  })
})

describe('when Billing cannot load', () => {
  it('says so instead of showing a paying student the Free plan, and loads on retry', async () => {
    const api = mockApi({
      'GET /users/me/subscription': [fail(500, 'Down'), ok(plan({ plan: 'GOLD', paymentProvider: 'FIB', currentPeriodEnd: inDays(10) }))],
    })
    const w = await mountSuspended(BillingPage)
    await shows(w, "We couldn't load your plan")
    expect(w.text()).not.toContain('No active subscription')

    await retry(w).trigger('click')
    await shows(w, 'Active subscription')
    expect(w.text()).not.toContain("We couldn't load your plan")
    expect(api.callsTo('GET /users/me/subscription')).toHaveLength(2)
  })

  it('still shows Free to someone who has no subscription', async () => {
    mockApi({ 'GET /users/me/subscription': fail(404, 'No subscription found') })
    const w = await mountSuspended(BillingPage)
    await shows(w, 'No active subscription')
    expect(w.text()).not.toContain("We couldn't load your plan")
  })

  it("doesn't say \"No payments yet\" when the payments didn't load", async () => {
    mockApi({ 'GET /subscriptions/fib/payments': [fail(500, 'Down'), ok([])] })
    const w = await mountSuspended(PaymentHistory)
    await shows(w, "We couldn't load your payments")
    expect(w.text()).not.toContain('No payments yet')

    await retry(w).trigger('click')
    await shows(w, 'No payments yet')
  })
})
