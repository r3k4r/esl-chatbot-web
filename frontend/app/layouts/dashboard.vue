<script setup lang="ts">
import { useAuthStore } from '~~/stores/auth'

useHead({
  bodyAttrs: { class: 'overflow-x-hidden' },
})

const route = useRoute()
const auth = useAuthStore()

// The user's own choice, remembered across visits (a cookie, so SSR renders it right).
const pinnedCollapsed = useCookie<boolean>('sidebar-collapsed', { default: () => false })
const collapsed = ref(pinnedCollapsed.value)
const mobileOpen = ref(false)

// A page that needs the width (chat) folds the sidebar to icons on entry;
// leaving it puts back the user's own choice.
watch(
  () => !!route.meta.collapseSidebar,
  (fold) => { collapsed.value = fold || pinnedCollapsed.value },
  { immediate: true },
)

// The dashboard guide: once for a new account, and again from "Take the tour" (?tour=1).
const { startIfDue } = useDashboardGuide()
onMounted(() => {
  watch(() => [route.fullPath, auth.isCheckedUser], () => startIfDue(route.path, route.query), { immediate: true })
})

function toggle() {
  collapsed.value = !collapsed.value
  if (!route.meta.collapseSidebar) pinnedCollapsed.value = collapsed.value
}
</script>

<template>
  <!-- Role unknown (the server didn't answer): no menu and no page, so nobody sees another role's screen -->
  <LayoutsDashboardSessionCheck v-if="!auth.isCheckedUser" />

  <div v-else class="flex h-dvh overflow-hidden bg-surface-page">
    <LayoutsDashboardSidebar
      :collapsed="collapsed"
      :mobile-open="mobileOpen"
      @toggle="toggle"
      @close-mobile="mobileOpen = false"
    />

    <div class="flex flex-col flex-1 min-w-0 overflow-hidden">
      <LayoutsDashboardHeader @open-sidebar="mobileOpen = true" />

      <main class="flex-1 min-h-0 overflow-hidden">
        <slot />
      </main>
    </div>
  </div>
</template>
