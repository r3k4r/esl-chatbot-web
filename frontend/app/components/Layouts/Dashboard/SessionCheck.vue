<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'

// The whole dashboard screen while we don't know who is signed in (the server didn't answer).
// The browser asks right after loading, so this is normally on screen for a moment; if there
// is still no answer it says so and keeps trying. Nobody is signed out for it.
const RETRY_EVERY_MS = 10_000

const { checking, failed, recheck } = useSessionCheck()
useIntervalFn(() => { if (failed.value) recheck() }, RETRY_EVERY_MS)
</script>

<template>
  <div class="grid h-dvh place-items-center overflow-y-auto bg-surface-page p-4">
    <BlockLoadError
      v-if="failed"
      class="max-w-2xl"
      title="We can't reach the server"
      description="You are still signed in. This is usually a brief connection problem, and we keep trying."
      :retrying="checking"
      @retry="recheck"
    />
    <div v-else role="status" class="flex flex-col items-center gap-4">
      <AppImage src="/only-logo-black-border-yellow-bg.svg" alt="" class="size-12 animate-pulse motion-reduce:animate-none" />
      <AppText size="15" class-list="text-text-muted">Loading your dashboard…</AppText>
    </div>
  </div>
</template>
