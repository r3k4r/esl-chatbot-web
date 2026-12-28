import { driver, type Config, type DriveStep, type PopoverDOM } from 'driver.js'
import 'driver.js/dist/driver.css'
import { useAuthStore } from '~~/stores/auth'
import { GUIDE_LABELS, GUIDE_READY, GUIDE_STEPS } from '~/common/data/guide-steps'
import type { GuideLang, GuideStep } from '~/common/types/guide-types'

// The dashboard guide (product tour), one per role (common/data/guide-steps.ts). It starts by
// itself on the dashboard while the account's guideSeenAt is null, and again from "Take the tour"
// in the account menu (/dashboard?tour=1). Finishing or skipping saves guideSeenAt on the account,
// so it shows once per person on any device. Students pick English or Kurdish on its first card;
// only the card changes language and direction, the dashboard stays English.
let running = false

const HTML_LANG: Record<GuideLang, string> = { en: 'en', ku: 'ckb' }

const onScreen = (el: Element | null): el is HTMLElement => {
  if (!el) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth
}
const find = (target: string) => document.querySelector(`[data-guide="${target}"]`)

/** The role's steps that are on screen. On phones the sidebar items become one step on the menu button. */
export function guideSteps(steps: GuideStep[], lang: GuideLang = 'en'): DriveStep[] {
  const labels = GUIDE_LABELS[lang]
  const out: DriveStep[] = []
  const folded: GuideStep[] = []
  let menuAt = -1
  for (const s of steps) {
    const el = s.target ? find(s.target) : null
    if (s.target && !onScreen(el)) {
      if (s.nav) { folded.push(s); if (menuAt < 0) menuAt = out.length }
      continue
    }
    const words = lang === 'ku' ? { title: s.title, ...s.ku } : s
    out.push({ element: el ?? undefined, popover: { title: words.title, description: words.text ?? s.text, side: s.side, align: 'start' } })
  }
  const menu = find('menu')
  if (folded.length && onScreen(menu)) {
    out.splice(menuAt, 0, { element: menu, popover: { title: labels.menu, description: labels.openMenu(folded.map((s) => s.title)), side: 'bottom', align: 'start' } })
  }
  return out
}

/** The English / Kurdish choice, under the text of the first card. */
function languageChoice(current: GuideLang, pick: (lang: GuideLang) => void) {
  const group = document.createElement('div')
  group.className = 'guide-languages'
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', 'Language')
  for (const lang of ['en', 'ku'] as const) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = GUIDE_LABELS[lang].name
    button.lang = HTML_LANG[lang]
    button.setAttribute('aria-pressed', String(lang === current))
    button.addEventListener('click', () => { if (lang !== current) pick(lang) })
    group.append(button)
  }
  return group
}

/** Resolves when the element is on the page (the dashboard has loaded), or after `timeout`. */
function whenOnPage(target: string, timeout = 8000): Promise<void> {
  return new Promise((resolve) => {
    const started = Date.now()
    const tick = () => (find(target) || Date.now() - started > timeout ? resolve() : setTimeout(tick, 150))
    tick()
  })
}

export function useDashboardGuide() {
  const auth = useAuthStore()
  const { locale } = useLocale()

  async function markSeen() {
    const user = auth.user
    if (!user || user.guideSeenAt) return
    user.guideSeenAt = new Date().toISOString() // no second auto-start while the request runs
    await useHttp({ method: 'POST', url: '/users/me/guide-seen', requireAuth: true, showToast: false })
  }

  /** Starts the tour for the signed-in role once its dashboard is on the page. */
  async function start() {
    const role = auth.getUser?.role
    if (running || !role) return
    running = true
    await whenOnPage(GUIDE_READY[role])
    await new Promise((r) => setTimeout(r, 300)) // let the cards finish their entrance
    const canChoose = role === 'STUDENT' // only the student steps have Kurdish words
    const config = (lang: GuideLang): Config => ({
      steps: guideSteps(GUIDE_STEPS[role], lang),
      showProgress: true,
      progressText: GUIDE_LABELS[lang].progress,
      nextBtnText: GUIDE_LABELS[lang].next,
      prevBtnText: GUIDE_LABELS[lang].back,
      doneBtnText: GUIDE_LABELS[lang].done,
      closeBtnLabel: GUIDE_LABELS[lang].close,
      popoverClass: 'tutelage-guide',
      overlayOpacity: 0.55,
      stagePadding: 6,
      stageRadius: 12,
      smoothScroll: true,
      onPopoverRender: (popover: PopoverDOM) => {
        popover.wrapper.dir = lang === 'ku' ? 'rtl' : 'ltr'
        popover.wrapper.lang = HTML_LANG[lang]
        if (canChoose && tour.isFirstStep()) popover.description.after(languageChoice(lang, show))
      },
      onDestroyed: () => {
        running = false
        markSeen()
      },
    })
    // A new config and the first card again: the tour keeps running, so it isn't saved as seen.
    const show = (lang: GuideLang) => {
      tour.setConfig(config(lang))
      tour.drive()
    }
    const tour = driver()
    show(canChoose && locale.value === 'ku' ? 'ku' : 'en')
  }

  /** On the dashboard: starts for a new account, or when asked with ?tour=1. */
  function startIfDue(path: string, query: Record<string, unknown>) {
    if (path !== '/dashboard') return
    const asked = query.tour === '1'
    if (!asked && auth.getUser?.guideSeenAt !== null) return // undefined = not loaded yet: don't guess
    if (asked) navigateTo({ path: '/dashboard', query: {} }, { replace: true })
    start()
  }

  return { start, startIfDue }
}
