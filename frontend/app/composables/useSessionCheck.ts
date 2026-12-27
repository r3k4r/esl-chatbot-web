import { useAuthStore } from '~~/stores/auth'

/**
 * For the moment when someone has a session but the server didn't say who they are (429, 5xx,
 * offline): asks again and, once it knows, runs the route rules (sign in, admin-only,
 * learner-only) on the page they are on.
 */
export function useSessionCheck() {
  const auth = useAuthStore()
  const router = useRouter()
  const checking = useState('session-checking', () => false)
  /** The browser has asked at least once and got no answer either. */
  const failed = useState('session-check-failed', () => false)

  async function recheck() {
    if (checking.value || auth.isCheckedUser) return
    checking.value = true
    try {
      const { path, query, hash, meta } = router.currentRoute.value
      // Going to the same page again runs the global middleware, which loads the user and
      // applies its rules. Public pages have no rules, so they only need the user.
      if (meta.requiresAuth || meta.guestOnly) await router.replace({ path, query, hash, force: true })
      else await auth.fetchUser()
    } finally {
      checking.value = false
      failed.value = !auth.isCheckedUser
    }
  }

  return { checking, failed, recheck }
}
