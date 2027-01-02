import { safeRedirect } from '~/lib/redirect'

/**
 * Where a visitor was heading before signing in or up, e.g. Billing with the plan they picked
 * on the landing page. Travels as `?redirect=` through every sign-in and sign-up step.
 */
export function useAuthRedirect() {
  const route = useRoute()
  const target = computed(() => safeRedirect(route.query.redirect))

  /** The page to open once signed in. */
  const afterAuth = computed(() => target.value ?? '/dashboard')
  /** The next step, still knowing where to go afterwards. */
  const withRedirect = (path: string) => target.value ? `${path}?redirect=${encodeURIComponent(target.value)}` : path

  return { afterAuth, withRedirect }
}
