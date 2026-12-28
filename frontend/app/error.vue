<script setup lang="ts">
import type { NuxtError } from '#app'

// 503 comes from the route guard: the API didn't answer, so the session is still fine and
// a reload is the way forward. Everything else is a missing page or a crash.
const props = defineProps<{ error: NuxtError }>()

const { t } = useI18n()
const retrying = ref(false)
function retry() { retrying.value = true; window.location.reload() }
useHead({ title: () => props.error.statusCode === 404 ? t('errorPage.notFound') : t('errorPage.other') })
</script>

<template>
  <div class="flex h-dvh items-center justify-center overflow-y-auto bg-surface-page p-4">
    <BlockLoadError v-if="error.statusCode === 503" class="max-w-2xl" title="We couldn't reach the server"
      description="You're still signed in. This is usually a brief connection problem, so try again in a moment."
      :retrying="retrying" @retry="retry" />
    <div v-else class="flex flex-col items-center text-center">
      <AppText size="48" weight="semibold" color="brand-primary" class-list="text-[48px]! leading-none">{{ error.statusCode }}</AppText>
      <AppText role="heading" aria-level="1" size="22" weight="semibold" class-list="mt-2">
        {{ error.statusCode === 404 ? t('errorPage.notFound') : t('errorPage.other') }}
      </AppText>
      <AppButton variant="primary" size="44" radius="8" to="/" :text="t('errorPage.home')" class-list="mt-6 px-6 text-[15px]" />
    </div>
  </div>
</template>
