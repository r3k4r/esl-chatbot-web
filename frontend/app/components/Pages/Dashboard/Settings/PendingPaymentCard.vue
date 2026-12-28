<script setup lang="ts">
import type { InitiateFibResult } from '~/common/types/subscription-types'

// Shown when the user has an unpaid FIB payment waiting. Without this, closing
// the payment dialog lost the QR permanently while the pending payment kept
// blocking new attempts.
defineProps<{
  payment: InitiateFibResult
  cancelling?: boolean
}>()

defineEmits<{ show: []; cancel: [] }>()

const { t, planName, interval, money, dateTime } = useBillingText()
</script>

<template>
  <div class="dash-card p-5">
    <div class="flex items-center gap-3 mb-4">
      <div
        class="size-10 rounded-xl flex items-center justify-center shrink-0"
        style="background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.2)"
      >
        <AppIconsax name="Clock" color="var(--color-brand-primary)" :size="18" />
      </div>
      <div>
        <AppText size="14" weight="semibold" class-list="block" :style="`color:var(--text-heading)`">
          {{ t('pending.title') }}
        </AppText>
        <AppText size="14" :style="`color:var(--text-muted)`">
          {{ planName(payment.plan) }} · {{ interval(payment.intervalMonths) }} · {{ money(payment.amountIQD) }}
        </AppText>
      </div>
    </div>

    <AppText size="13" class-list="block mb-3" :style="`color:var(--text-body)`">
      {{ t('pending.text', { expiry: dateTime(payment.validUntil) }) }}
    </AppText>

    <!-- FIB can take a few minutes to report a payment. Cancelling in that window used
         to be how people lost money, so warn before they do it. -->
    <div
      class="flex items-start gap-2 px-4 py-3 rounded-xl mb-4"
      style="background:var(--status-blocked-bg);border:1px solid var(--border-inner)"
    >
      <AppIconsax name="InfoCircle" color="var(--status-blocked-text)" :size="16" class="mt-0.5 shrink-0" />
      <AppText size="13" :style="`color:var(--text-body)`">
        <strong>{{ t('pending.paidQuestion') }}</strong> {{ t('pending.paidNote') }}
      </AppText>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <AppButton
        variant="primary" size="36" radius="8"
        icon="ScanBarcode" :icon-config="{ color: 'white', size: 16 }"
        :text="t('pending.show')"
        class="flex-1 justify-center"
        @click="$emit('show')"
      />
      <AppButton
        variant="secondary" size="36" radius="8"
        icon="CloseCircle" :icon-config="{ color: '#ef4444', size: 16 }"
        :text="t('pending.cancel')"
        class="flex-1 justify-center"
        style="color:#ef4444;border-color:rgba(239,68,68,0.4)"
        :loading="cancelling"
        @click="$emit('cancel')"
      />
    </div>
  </div>
</template>
