<script setup lang="ts">
import type { FibPaymentRecord } from '~/common/types/subscription-types'

// Users could see a plan and a price but had no record of what they were actually
// charged, which makes any billing question impossible to answer for themselves.
const { listFibPayments } = useSubscription()
const { t, planName, interval, money, date } = useBillingText()

const payments = ref<FibPaymentRecord[]>([])
const loading = ref(true)
const failed = ref(false)

async function load() {
  loading.value = true
  const res = await listFibPayments()
  failed.value = !res.success
  payments.value = res.success ? ((res.data as any)?.data ?? []) : []
  loading.value = false
}

onMounted(load)

// What actually happened to the user's money, in their words. Order matters: the
// "we don't know yet" states must be caught before the definitive ones, because FIB
// settlement can take one to two days and telling someone their payment failed when
// it is merely slow is how people end up paying twice.
function outcome(p: FibPaymentRecord): { label: string; bg: string; color: string } {
  if (p.wasCharged && p.fibStatus === 'CANCELLED') {
    return { label: t('history.paidCancelled'), bg: 'var(--status-inactive-bg)', color: 'var(--status-inactive-text)' }
  }
  if (p.wasCharged) {
    return { label: t('history.paid'), bg: 'var(--status-active-bg)', color: 'var(--status-active-text)' }
  }
  if (p.fibStatus === 'DRAFT' && p.awaitingConfirmation) {
    return { label: t('history.awaiting'), bg: 'var(--surface-raised)', color: 'var(--text-muted)' }
  }
  // Never activated, but we are still polling FIB about it — genuinely unknown.
  if (p.awaitingConfirmation) {
    return { label: t('history.checking'), bg: 'var(--status-blocked-bg)', color: 'var(--status-blocked-text)' }
  }
  return { label: t('history.none'), bg: 'var(--status-inactive-bg)', color: 'var(--status-inactive-text)' }
}

// Shown under any row we are still unsure about, so the user knows the system is
// still working on it and doesn't try to pay again.
const isUnresolved = (p: FibPaymentRecord) => !p.wasCharged && p.awaitingConfirmation
</script>

<template>
  <div class="dash-card p-5">
    <div class="flex items-center gap-3 mb-4">
      <div
        class="size-10 rounded-xl flex items-center justify-center shrink-0"
        style="background:var(--surface-well)"
      >
        <AppIconsax name="Receipt2" color="var(--color-text-muted)" :size="18" />
      </div>
      <div>
        <AppText size="14" weight="semibold" class-list="block" :style="`color:var(--text-heading)`">
          {{ t('history.title') }}
        </AppText>
        <AppText size="13" :style="`color:var(--text-muted)`">
          {{ t('history.subtitle') }}
        </AppText>
      </div>
    </div>

    <div v-if="loading" class="space-y-2">
      <UiSkeleton v-for="i in 3" :key="i" class="h-14 w-full rounded-xl" />
    </div>

    <!-- Not "No payments yet": someone who paid would think their money is lost -->
    <UiEmpty v-else-if="failed" role="alert">
      <UiEmptyMedia>
        <AppIconsax name="Receipt2" color="var(--color-text-subtle)" :size="28" />
      </UiEmptyMedia>
      <UiEmptyContent>
        <UiEmptyTitle>{{ t('loadError.payments') }}</UiEmptyTitle>
        <UiEmptyDescription>{{ t('loadError.text') }}</UiEmptyDescription>
        <AppButton
          variant="secondary" size="38" radius="8"
          icon="Refresh" :icon-config="{ color: 'currentColor', size: 16 }"
          :text="t('loadError.retry')"
          @click="load"
        />
      </UiEmptyContent>
    </UiEmpty>

    <UiEmpty v-else-if="payments.length === 0">
      <UiEmptyMedia>
        <AppIconsax name="Receipt2" color="var(--color-text-subtle)" :size="28" />
      </UiEmptyMedia>
      <UiEmptyContent>
        <UiEmptyTitle>{{ t('history.emptyTitle') }}</UiEmptyTitle>
        <UiEmptyDescription>{{ t('history.emptyText') }}</UiEmptyDescription>
      </UiEmptyContent>
    </UiEmpty>

    <div v-else class="space-y-2">
      <div
        v-for="p in payments"
        :key="p.fibSubscriptionId"
        class="flex items-center justify-between gap-3 px-4 py-3 rounded-xl"
        style="background:var(--surface-raised);border:1px solid var(--border-inner)"
      >
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <AppText size="14" weight="semibold" :style="`color:var(--text-heading)`">
              {{ planName(p.plan) }} · {{ interval(p.intervalMonths) }}
            </AppText>
            <span
              class="text-[12px] font-semibold px-2 py-0.5 rounded-md font-poppins"
              :style="`background:${outcome(p).bg};color:${outcome(p).color}`"
            >
              {{ outcome(p).label }}
            </span>
          </div>
          <AppText size="13" class-list="block mt-0.5" :style="`color:var(--text-muted)`">
            {{ t('history.started', { date: date(p.createdAt) }) }}
            <template v-if="p.activatedAt"> · {{ t('history.activated', { date: date(p.activatedAt) }) }}</template>
            <template v-if="p.cancelledAt"> · {{ t('history.cancelled', { date: date(p.cancelledAt) }) }}</template>
          </AppText>
          <AppText
            v-if="isUnresolved(p)"
            size="13" class-list="block mt-1" :style="`color:var(--text-muted)`"
          >
            {{ t('history.unresolved') }}
          </AppText>
        </div>
        <AppText
          size="14" weight="bold" class-list="shrink-0"
          :style="`color:${p.wasCharged ? 'var(--text-heading)' : 'var(--text-subtle)'}`"
        >
          {{ money(p.amountIQD) }}
        </AppText>
      </div>
    </div>
  </div>
</template>
