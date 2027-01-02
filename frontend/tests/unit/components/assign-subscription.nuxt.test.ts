import { describe, it, expect, afterEach, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AssignSubscriptionModal from '~/components/Pages/Dashboard/Users/AssignSubscriptionModal.vue'
import { nextTick } from 'vue'
import { mockFetch, ok, fail, sampleUser } from '../helpers/fetch-mock'

// One dialog serves every student on the page, so nothing may leak from the last one.
type Form = { paymentProvider: string; durationMode: string; loadingUser: boolean }
const base = () => useRuntimeConfig().public.baseUrl as string
const student = (id: string, subscription: object) => ok(sampleUser({ id, subscription }))
const assignButton = () => [...document.body.querySelectorAll('button')].find((b) => b.textContent?.includes('Assign plan'))!

async function openFor(w: Awaited<ReturnType<typeof mountSuspended>>, userId: string) {
  await w.setProps({ open: false })
  await w.setProps({ open: true, userId })
  await vi.waitFor(() => expect((w.vm as unknown as Form).loadingUser).toBe(false))
}

afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = '' })

describe('AssignSubscriptionModal', () => {
  it('starts on cash for every student, whatever was picked for the last one', async () => {
    mockFetch({
      'GET /users/a': student('a', { plan: 'GOLD', status: 'ACTIVE', currentPeriodEnd: null }),
      'GET /users/b': student('b', { plan: 'GOLD', status: 'ACTIVE', currentPeriodEnd: null }),
    }, base())
    const w = await mountSuspended(AssignSubscriptionModal, { props: { open: false, userId: null } })
    await openFor(w, 'a')
    const form = w.vm as unknown as Form
    form.paymentProvider = 'FIB'
    form.durationMode = 'date'

    await openFor(w, 'b')
    assignButton().click()
    expect(w.emitted('save')).toEqual([[{ plan: 'GOLD', paymentProvider: 'CASH', durationMonths: 3 }]])
  })

  it('sends the end of the chosen day, so the last day is included', async () => {
    const end = new Date(Date.now() + 40 * 86_400_000)
    end.setHours(23, 59, 59, 0)
    mockFetch({ 'GET /users/a': student('a', { plan: 'GOLD', status: 'ACTIVE', currentPeriodEnd: end.toISOString() }) }, base())
    const w = await mountSuspended(AssignSubscriptionModal, { props: { open: false, userId: null } })
    await openFor(w, 'a')
    ;(w.vm as unknown as Form).durationMode = 'date'
    await nextTick()
    assignButton().click()
    expect(w.emitted('save')).toEqual([[{ plan: 'GOLD', paymentProvider: 'CASH', endDate: end.toISOString() }]])
  })

  it("can't assign anything when the student didn't load", async () => {
    mockFetch({ 'GET /users/a': fail(500, 'Down') }, base())
    const w = await mountSuspended(AssignSubscriptionModal, { props: { open: false, userId: null } })
    await openFor(w, 'a')
    expect(assignButton().disabled).toBe(true)
  })
})
