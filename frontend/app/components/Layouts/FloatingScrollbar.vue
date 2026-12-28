<script setup lang="ts">
import { useEventListener, useResizeObserver } from '@vueuse/core'

// The public pages' scrollbar: a slim thumb floating over the page, so dark sections reach the
// edge of the window (the browser's own, styled in main.css, takes a 10px strip beside the page).
// The page still scrolls natively; this only shows the position and can be dragged. Mouse only:
// touch screens keep their own scrollbar, which already floats.
useHead({ htmlAttrs: { class: 'floating-scrollbar' } })

const bar = useTemplateRef<HTMLElement>('bar')
const thumb = reactive({ height: 0, top: 0 }) // height 0 = the page fits, nothing to scroll
let perPixel = 0 // page px scrolled per px the thumb moves

function measure() {
  const view = window.innerHeight
  const page = document.documentElement.scrollHeight
  const max = page - view
  thumb.height = max > 1 ? Math.max(48, (view * view) / page) : 0
  perPixel = max / (view - thumb.height)
  thumb.top = Math.min(max, Math.max(0, window.scrollY)) / perPixel || 0
}
onMounted(measure)
useEventListener('scroll', measure, { passive: true })
useEventListener('resize', measure)
useResizeObserver(() => bar.value?.parentElement, measure) // the page grew or shrank

const dragging = ref(false)
let from = { pointer: 0, scroll: 0 }
function grab(e: PointerEvent) {
  if (e.button !== 0) return
  dragging.value = true
  from = { pointer: e.clientY, scroll: window.scrollY }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function drag(e: PointerEvent) {
  if (dragging.value) window.scrollTo({ top: from.scroll + (e.clientY - from.pointer) * perPixel, behavior: 'instant' })
}
</script>

<template>
  <div ref="bar" class="pointer-events-none fixed inset-y-0 right-0 z-50 hidden w-3 pointer-fine:block" aria-hidden="true">
    <div v-show="thumb.height" class="group pointer-events-auto absolute right-0 top-0 w-3 touch-none select-none p-[3px]"
      :style="{ height: `${thumb.height}px`, transform: `translateY(${thumb.top}px)` }"
      @pointerdown.prevent="grab" @pointermove="drag" @lostpointercapture="dragging = false">
      <div class="size-full rounded-full transition-colors duration-150 group-hover:bg-text-muted"
        :class="dragging ? 'bg-text-muted' : 'bg-text-subtle'" />
    </div>
  </div>
</template>

<style>
@media (pointer: fine) {
  html.floating-scrollbar { scrollbar-width: none; }
  html.floating-scrollbar::-webkit-scrollbar { display: none; }
}
</style>
