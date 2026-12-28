<script setup lang="ts">
// The Billing page is the one dashboard page in both languages, so it carries its own choice.
const { locale, locales, setLocale, t } = useBillingText()
</script>

<template>
  <div role="group" :aria-label="t('language')" class="flex gap-2">
    <AppButton
      v-for="l in locales"
      :key="l.code"
      variant="secondary" size="40" radius="8"
      :text="l.name"
      :lang="l.language"
      :aria-pressed="locale === l.code"
      :class="locale === l.code ? 'border-brand-primary! bg-surface-well! text-text-heading!' : ''"
      @click="setLocale(l.code)"
    />
  </div>
</template>
