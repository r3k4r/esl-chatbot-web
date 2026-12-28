<script setup lang="ts">
// The three plans side by side, so the difference is clear before choosing.
const { t, ta, planName } = useBillingText()

const rows = computed(() => {
  const [labels, free, gold, premium] = ['labels', 'free', 'gold', 'premium'].map(k => ta(`billing.compare.${k}`)) as [string[], string[], string[], string[]]
  return labels.map((label, i) => ({ label, free: free[i], gold: gold[i], premium: premium[i] }))
})
</script>

<template>
  <section aria-labelledby="plan-compare" class="dash-card overflow-hidden">
    <AppText id="plan-compare" size="16" weight="semibold" class-list="px-5 pt-5">{{ t('compare.title') }}</AppText>
    <table class="mt-3 w-full text-[14px]">
      <thead>
        <tr class="border-b border-border-inner">
          <th class="ps-5 pe-2 py-2 text-start font-medium text-text-muted"><span class="sr-only">{{ t('compare.feature') }}</span></th>
          <th class="px-2 py-2 text-center font-semibold text-text-muted">{{ planName('FREE') }}</th>
          <th class="px-2 py-2 text-center font-semibold" style="color:#f59e0b">{{ planName('GOLD') }}</th>
          <th class="ps-2 pe-5 py-2 text-center font-semibold text-brand-primary">{{ planName('PREMIUM') }}</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-border-inner">
        <tr v-for="r in rows" :key="r.label">
          <td class="ps-5 pe-2 py-2.5 text-text-body">{{ r.label }}</td>
          <td class="px-2 py-2.5 text-center ltr:tabular-nums text-text-muted">{{ r.free }}</td>
          <td class="px-2 py-2.5 text-center font-medium ltr:tabular-nums text-text-heading">{{ r.gold }}</td>
          <td class="ps-2 pe-5 py-2.5 text-center font-medium ltr:tabular-nums text-text-heading">{{ r.premium }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>
