<script setup lang="ts">
import type { UserSubscriptionDetail } from '~/common/types/subscription-types'

definePageMeta({ layout: 'dashboard', requiresAuth: true, learnerOnly: true })
useSeo({ title: 'Billing', noindex: true })

const { getMySubscription } = useSubscription()
const { t, dir, htmlLang } = useBillingText()

const loading = ref(true)
const failed = ref(false)
const subscription = ref<UserSubscriptionDetail | null>(null)

async function fetchSub() {
  loading.value = true
  const res = await getMySubscription()
  // Only a real "no subscription" means Free. Anything else is unknown, and showing Free then
  // makes someone who paid think their plan is gone, and buy it again.
  failed.value = !res.success && res.status !== 404
  subscription.value = res.success && res.data ? ((res.data as any).data ?? (res.data as any)) : null
  loading.value = false
}

onMounted(fetchSub)
</script>

<template>
  <!-- Full width: current plan | compare | paying with FIB, then the checkout, then history -->
  <div :dir="dir" :lang="htmlLang" class="h-full overflow-y-auto page-padding md:p-6">
    <div class="space-y-5">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <AppText size="24" weight="semibold" font-family="poppins" class-list="ltr:tracking-tight">{{ t('title') }}</AppText>
          <AppText size="14" color="neutral-400" class-list="mt-0.5">{{ t('subtitle') }}</AppText>
        </div>
        <PagesDashboardSettingsBillingLanguage />
      </header>

      <template v-if="loading">
        <div class="grid gap-5 md-lg:grid-cols-2 xl:grid-cols-3">
          <UiSkeleton v-for="n in 3" :key="n" class="h-64 rounded-xl" />
        </div>
        <UiSkeleton class="h-96 rounded-xl" />
      </template>
      <BlockLoadError
        v-else-if="failed"
        :title="t('loadError.plan')"
        :description="t('loadError.text')"
        :retry-text="t('loadError.retry')"
        @retry="fetchSub"
      />
      <PagesDashboardSettingsSubscriptionPanel v-else :subscription="subscription" @refreshed="fetchSub">
        <template #beside>
          <PagesDashboardSettingsPlanComparison />
          <PagesDashboardSettingsFibPaymentInfo />
        </template>
      </PagesDashboardSettingsSubscriptionPanel>

      <PagesDashboardSettingsPaymentHistory v-if="!loading" />
    </div>
  </div>
</template>
