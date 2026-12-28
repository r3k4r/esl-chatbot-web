import { toast } from 'vue-sonner'
import { useAuthStore } from '~~/stores/auth'
import type { ChatSession, ChatMessage } from '~/common/types/dashboard-types'
import type {
  SessionListItem,
  SessionDetail,
  ChatMessage as ApiChatMessage,
} from '~/common/types/chat-types'
import { getLimits } from '~/common/data/plan-limits'
import { useVoiceChat } from '~/composables/useVoiceChat'

export function useChatPage() {
  const authStore = useAuthStore()
  const { listSessions, createSession, getSession, sendMessage, endSession, updateSession, deleteSession } = useSessions()
  const {
    voiceState,
    partialTranscript,
    audioStream,
    recordingSeconds,
    reviewUrl,
    reviewSeconds,
    acquireStream,
    startRecording,
    stopRecording,
    stopForReview,
    sendReviewed,
    cancelRecording,
  } = useVoiceChat()
  const route = useRoute()
  const router = useRouter()

  const userInitial = computed(() => {
    const name = authStore.getUser?.username ?? authStore.getUser?.email ?? 'U'
    return name.charAt(0).toUpperCase()
  })

  const plan = computed(() => authStore.getUser?.subscription?.plan ?? 'FREE')
  const limits = computed(() => getLimits(plan.value))
  const subActive = computed(() => authStore.getUser?.subscription?.status === 'ACTIVE')

  // There are two very different reasons a subscription is inactive, and the UI used
  // to conflate them — sending an unverified FREE user to the billing page as if the
  // AI tutor were a paid feature. It isn't: verifying your email (or linking Google)
  // flips FREE from INACTIVE to ACTIVE for free.
  const needsVerification = computed(
    () => !subActive.value && authStore.getUser?.emailVerified === false,
  )
  const needsBilling = computed(() => !subActive.value && !needsVerification.value)

  // ─── State ───────────────────────────────────────────────────────────────
  const rawSessions = ref<SessionListItem[]>([])
  const sessions = ref<ChatSession[]>([])
  const activeSessionId = ref<string | null>(null)
  const activeSession = ref<SessionDetail | null>(null)

  const messages = ref<ChatMessage[]>([])
  const messageEntities = ref<ApiChatMessage[]>([])

  const input = ref('')
  const search = ref('')
  const thinking = ref(false)
  const sending = ref(false)
  const ending = ref(false)
  const creating = ref(false)
  const refreshing = ref(false)

  const threadRef = ref<{ scrollEl: HTMLElement | null } | null>(null)
  const composerRef = ref<{ focus: () => void } | null>(null)

  function focusComposer() {
    nextTick(() => composerRef.value?.focus())
  }

  // ─── Derived ─────────────────────────────────────────────────────────────
  const userMessageCount = computed(() => messageEntities.value.filter((m) => m.role === 'USER').length)

  const lastEval = computed(() => {
    for (let i = messageEntities.value.length - 1; i >= 0; i--) {
      const e = messageEntities.value[i]
      if (e?.role === 'USER' && e.evaluation) return e.evaluation
    }
    return null
  })

  const cefrLabel = computed(() => lastEval.value?.detectedCefrLevel ?? '—')
  const accuracyLabel = computed(() => {
    const evals = messageEntities.value
      .filter((m) => m.role === 'USER' && m.evaluation)
      .map((m) => m.evaluation!)
    if (!evals.length) return '—'
    const avg = evals.reduce((a, b) => a + (b.overallScore ?? 0), 0) / evals.length
    return `${Math.round(avg)}%`
  })

  const isSessionEnded = computed(() => !!activeSession.value?.endedAt)
  const hardCapReached = computed(() => userMessageCount.value >= limits.value.messagesPerSessionHard)
  const composerDisabled = computed(
    () => sending.value || thinking.value || isSessionEnded.value || hardCapReached.value || !subActive.value,
  )
  const isRecording = computed(() => voiceState.value === 'recording')
  const isReviewing = computed(() => voiceState.value === 'review')
  const isTranscribing = computed(() => voiceState.value === 'processing')
  /** The mic is unusable for the same reasons the text box is — plus mid-turn. */
  const micDisabled = computed(() => composerDisabled.value || isTranscribing.value)
  /** Send is live for a typed message, a live recording, or one being reviewed. */
  const canSend = computed(() => {
    if (isRecording.value || isReviewing.value) return true
    return !composerDisabled.value && !!input.value.trim()
  })
  const recordingClock = computed(() => {
    const m = Math.floor(recordingSeconds.value / 60)
    const s = recordingSeconds.value % 60
    return `${m}:${String(s).padStart(2, '0')}`
  })
  /** Populated once a session ends — drives the end-of-session summary panel. */
  const sessionEvaluation = computed(() => activeSession.value?.evaluation ?? null)

  const todaysCount = computed(() => {
    const today = new Date().toDateString()
    return rawSessions.value.filter((s) => new Date(s.createdAt).toDateString() === today).length
  })
  const dailyLimitReached = computed(() => todaysCount.value >= limits.value.sessionsPerDay)

  const filteredSessions = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return sessions.value
    return sessions.value.filter(
      (s) => s.title.toLowerCase().includes(q) || s.preview.toLowerCase().includes(q),
    )
  })

  /** The open chat's name, from the list (which reloads after each reply, so the AI name shows up). */
  const activeTitle = computed(
    () => sessions.value.find((s) => s.id === activeSessionId.value)?.title ?? 'New chat',
  )

  // Pinned chats get their own group on top; Today / Earlier hold the rest.
  const pinnedList = computed(() => filteredSessions.value.filter((s) => s.pinned))
  const todayList = computed(() => {
    const today = new Date().toDateString()
    return filteredSessions.value.filter((s) => {
      const raw = rawSessions.value.find((r) => r.id === s.id)
      return !s.pinned && raw ? new Date(raw.createdAt).toDateString() === today : false
    })
  })
  const earlierList = computed(() => {
    const today = new Date().toDateString()
    return filteredSessions.value.filter((s) => {
      const raw = rawSessions.value.find((r) => r.id === s.id)
      return !s.pinned && raw ? new Date(raw.createdAt).toDateString() !== today : false
    })
  })

  // ─── Timer ───────────────────────────────────────────────────────────────
  // This counts ACTIVE time — seconds actually spent on the chat page with the tab
  // in the foreground. It used to be wall-clock (`now - startedAt`), so leaving for
  // lunch with a session open reported an hour of "practice" for two minutes of work.
  // Accumulated per session in sessionStorage so leaving the page and coming back
  // continues the count instead of resetting to zero.
  const activeSeconds = ref(0)
  let timerHandle: ReturnType<typeof setInterval> | null = null

  const timerKey = (id: string) => `chat-active-seconds:${id}`

  function readStored(id: string): number {
    if (!import.meta.client) return 0
    const raw = Number(sessionStorage.getItem(timerKey(id)))
    return Number.isFinite(raw) && raw > 0 ? raw : 0
  }

  function persistSeconds() {
    if (!import.meta.client || !activeSessionId.value) return
    try { sessionStorage.setItem(timerKey(activeSessionId.value), String(activeSeconds.value)) }
    catch { /* storage unavailable (private mode) — the timer just won't survive a page change */ }
  }

  const sessionTimer = computed(() => {
    // An ended session shows its final duration from the server, which is the
    // number the backend actually recorded — not our client-side tally.
    const total = isSessionEnded.value && activeSession.value?.durationSeconds != null
      ? activeSession.value.durationSeconds
      : activeSeconds.value
    const m = String(Math.floor(total / 60)).padStart(2, '0')
    const s = String(Math.floor(total % 60)).padStart(2, '0')
    return `${m}:${s}`
  })

  function shouldTick() {
    if (!activeSessionId.value || isSessionEnded.value) return false
    // Backgrounded tab / another app on mobile = not practising.
    return !import.meta.client || document.visibilityState === 'visible'
  }

  function startTicking() {
    if (timerHandle) return
    timerHandle = setInterval(() => {
      if (!shouldTick()) return
      activeSeconds.value++
      // Persist every 5s rather than every tick — cheap, and at most 5s is lost.
      if (activeSeconds.value % 5 === 0) persistSeconds()
    }, 1000)
  }

  function stopTicking() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null }
    persistSeconds()
  }

  watch(activeSessionId, (id) => {
    persistSeconds()
    activeSeconds.value = id ? readStored(id) : 0
  })

  onMounted(() => {
    startTicking()
    document.addEventListener('visibilitychange', persistSeconds)
  })

  onBeforeUnmount(() => {
    stopTicking()
    if (import.meta.client) document.removeEventListener('visibilitychange', persistSeconds)
  })

  // ─── Scroll ──────────────────────────────────────────────────────────────
  function scrollBottom() {
    nextTick(() => {
      const el = threadRef.value?.scrollEl
      if (el) el.scrollTop = el.scrollHeight
    })
  }
  watch([() => messages.value.length, thinking], scrollBottom)

  // ─── Formatters ──────────────────────────────────────────────────────────
  function fmtTime(iso: string) {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return ''
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  function fmtWhen(iso: string) {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return ''
    const min = Math.floor((Date.now() - d.getTime()) / 60000)
    if (min < 1) return 'Now'
    if (min < 60) return `${min}m`
    const h = Math.floor(min / 60)
    if (h < 24) return `${h}h`
    const days = Math.floor(h / 24)
    if (days === 1) return 'Yesterday'
    if (days < 7) return `${days}d`
    if (days < 30) return `${Math.floor(days / 7)}w`
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  function toChatSession(s: SessionListItem): ChatSession {
    return {
      id: s.id,
      // The AI names the chat on its first reply; until then it is just a new chat.
      title: s.title || s.topic || 'New chat',
      when: fmtWhen(s.startedAt || s.createdAt),
      active: s.id === activeSessionId.value,
      pinned: s.isPinned,
      preview: s.summary || (s.endedAt ? 'Session ended' : `${s.messageCount} messages`),
    }
  }

  function toChatMessage(m: ApiChatMessage): ChatMessage {
    const c = m.evaluation?.corrections?.[0]
    return {
      who: m.role === 'USER' ? 'user' : 'ai',
      text: m.content,
      time: fmtTime(m.createdAt),
      type: m.type,
      audioUrl: m.audioUrl ?? null,
      correction: c
        ? { original: c.original ?? '', suggested: c.corrected ?? '', why: c.explanation ?? '' }
        : undefined,
    }
  }

  function rebuildSessions() {
    sessions.value = rawSessions.value.map(toChatSession)
  }

  async function streamReveal(targetIndex: number, fullText: string) {
    const total = fullText.length
    const stepDelay = total > 400 ? 8 : total > 150 ? 14 : 22
    for (let i = 1; i <= total; i++) {
      if (!messages.value[targetIndex]) return
      messages.value[targetIndex].text = fullText.slice(0, i)
      if (i % 3 === 0) await new Promise((r) => setTimeout(r, stepDelay))
    }
  }

  /** Types out the last bubble's reply, then says which words it added to the flashcards. */
  async function revealReply(text: string, newWords?: string[]) {
    const bubble = messages.value.at(-1)
    await streamReveal(messages.value.length - 1, text)
    if (!bubble || !newWords?.length) return
    bubble.newWords = newWords
    if (messages.value.at(-1) === bubble) scrollBottom()
  }

  // ─── Session helpers ──────────────────────────────────────────────────────
  async function ensureSession(): Promise<string | null> {
    if (activeSessionId.value) return activeSessionId.value
    if (dailyLimitReached.value) {
      toast.error(`Daily session limit reached (${limits.value.sessionsPerDay}/day on ${plan.value}).`)
      return null
    }
    creating.value = true
    const res = await createSession({ mode: 'TEXT', topic: null })
    creating.value = false
    if (!res.success) {
      if (res.status === 403) toast.error('You need an active subscription to start a session.')
      else if (res.status === 429) toast.error('Daily session limit reached.')
      else toast.error(res.message || 'Could not start session')
      return null
    }
    const session = res.data?.data
    if (!session) return null
    rawSessions.value = [session, ...rawSessions.value]
    activeSessionId.value = session.id
    router.replace({ query: { session: session.id } })
    activeSession.value = { ...session, messages: [], evaluation: null }
    messageEntities.value = []
    messages.value = []
    rebuildSessions()
    return session.id
  }

  // ─── API actions ──────────────────────────────────────────────────────────
  // The page opens on a blank chat, like any AI app. Only a `?session=` link
  // (search, notifications, a reload) opens an existing one.
  async function loadSessions() {
    const res = await listSessions({ limit: 30 })
    if (!res.success) return
    rawSessions.value = res.data?.data ?? []
    rebuildSessions()
    const fromQuery = route.query.session as string | undefined
    if (!activeSessionId.value && fromQuery) await openSession(fromQuery)
  }

  async function openSession(id: string | number, skipIfSame = true) {
    const sid = String(id)
    if (skipIfSame && activeSessionId.value === sid && activeSession.value) return
    activeSessionId.value = sid
    router.replace({ query: { session: sid } })
    const res = await getSession(sid)
    if (!res.success) { toast.error(res.message || 'Could not load session'); return }
    const detail = res.data?.data
    if (!detail) return
    activeSession.value = detail
    messageEntities.value = detail.messages ?? []
    messages.value = messageEntities.value.map(toChatMessage)
    rebuildSessions()
    scrollBottom()
  }

  /** A blank chat. The session itself is created by the first message (ensureSession),
   *  so opening and leaving an empty chat never spends one of the day's sessions. */
  function newSession() {
    if (creating.value || sending.value) return
    activeSessionId.value = null
    activeSession.value = null
    messageEntities.value = []
    messages.value = []
    router.replace({ query: {} })
    focusComposer()
  }

  async function send() {
    // Send is one button for every mode: it ends a live recording and ships it,
    // or ships one you've just listened back to. Stopping and sending used to be
    // welded onto the mic button (a "stop" square), which read as pause and left
    // Send dead.
    if (voiceState.value === 'recording') {
      stopRecording()
      return
    }
    if (voiceState.value === 'review') {
      sendReviewed()
      return
    }
    if (!input.value.trim() || composerDisabled.value) return
    const text = input.value.trim()
    input.value = ''

    const sid = await ensureSession()
    if (!sid) { input.value = text; return }

    const nowIso = new Date().toISOString()
    messages.value.push({ who: 'user', text, time: fmtTime(nowIso) })
    messageEntities.value.push({ id: `tmp-${Date.now()}`, role: 'USER', type: 'TEXT', content: text, createdAt: nowIso })

    sending.value = true
    thinking.value = true

    const res = await sendMessage(sid, text, 'TEXT')
    sending.value = false

    if (!res.success) {
      messages.value.pop()
      messageEntities.value.pop()
      thinking.value = false
      input.value = text
      if (res.status === 429) toast.error(res.message || `Message limit reached (${limits.value.messagesPerSessionHard}).`)
      else if (res.status === 409) toast.error('This session has ended. Start a new one.')
      else if (res.status === 403) toast.error('Subscription required.')
      else toast.error(res.message || 'Could not send message')
      return
    }

    const payload = res.data?.data
    if (!payload) { thinking.value = false; return }

    const userApi: ApiChatMessage = {
      id: payload.userMessage?.id ?? `u-${Date.now()}`,
      role: 'USER',
      type: 'TEXT',
      content: payload.userMessage?.content ?? text,
      wordCount: payload.userMessage?.wordCount,
      createdAt: payload.userMessage?.createdAt ?? nowIso,
      evaluation: payload.evaluation ?? null,
    }
    messageEntities.value[messageEntities.value.length - 1] = userApi
    messages.value[messages.value.length - 1] = toChatMessage(userApi)

    const aiText = payload.assistantMessage?.content ?? ''
    const aiApi: ApiChatMessage = {
      id: payload.assistantMessage?.id ?? `ai-${Date.now()}`,
      role: 'ASSISTANT',
      type: 'TEXT',
      content: aiText,
      createdAt: payload.assistantMessage?.createdAt ?? new Date().toISOString(),
    }
    messageEntities.value.push(aiApi)
    messages.value.push({ who: 'ai', text: '', time: fmtTime(aiApi.createdAt) })
    thinking.value = false
    await revealReply(aiText, payload.newWords)

    if (userMessageCount.value === limits.value.messagesPerSessionSoft) {
      const left = limits.value.messagesPerSessionHard - userMessageCount.value
      toast.message(`Heads up — ${left} message${left === 1 ? '' : 's'} left before the session cap.`)
    }
    if (limits.value.messagesPerDayHard && userMessageCount.value >= limits.value.messagesPerDayHard - 2) {
      const left = limits.value.messagesPerDayHard - userMessageCount.value
      if (left > 0) toast.message(`${left} daily message${left === 1 ? '' : 's'} left on ${plan.value}.`)
    }

    loadSessions()
  }

  async function endCurrent() {
    if (!activeSessionId.value || ending.value || isSessionEnded.value) return
    ending.value = true
    const res = await endSession(activeSessionId.value)
    ending.value = false
    if (!res.success) {
      if (res.status === 409) toast.message('Session was already ended.')
      else toast.error(res.message || 'Could not end session')
      return
    }
    const data = res.data?.data
    if (!data) return
    const e = data.evaluation
    if (activeSession.value) {
      activeSession.value.endedAt = data.endedAt ?? new Date().toISOString()
      // Keep the evaluation on the session so the end-of-session panel can show
      // the real scores instead of a toast that vanishes after 6 seconds.
      if (e) activeSession.value.evaluation = e
    }
    if (e) {
      toast.success(`Session ended · ${Math.round(e.avgOverallScore ?? 0)}/100${e.detectedCefrLevel ? ` · CEFR ${e.detectedCefrLevel}` : ''}`, { duration: 6000 })
    } else {
      toast.success('Session ended')
    }
    loadSessions()
  }

  // ─── Chat list: rename / pin / delete ──────────────────────────────────────
  function patchRaw(id: string, patch: Partial<SessionListItem>) {
    rawSessions.value = rawSessions.value.map((s) => (s.id === id ? { ...s, ...patch } : s))
    rebuildSessions()
  }

  async function renameSession(id: string | number, title: string) {
    const sid = String(id)
    const next = title.trim()
    const before = rawSessions.value.find((s) => s.id === sid)
    if (!before || !next || next === before.title) return
    patchRaw(sid, { title: next }) // shown at once; put back if the server says no
    const res = await updateSession(sid, { title: next })
    if (!res.success) { patchRaw(sid, { title: before.title }); toast.error(res.message || 'Could not rename the chat') }
  }

  async function togglePin(id: string | number) {
    const sid = String(id)
    const before = rawSessions.value.find((s) => s.id === sid)
    if (!before) return
    patchRaw(sid, { isPinned: !before.isPinned })
    const res = await updateSession(sid, { isPinned: !before.isPinned })
    if (!res.success) { patchRaw(sid, { isPinned: before.isPinned }); toast.error(res.message || 'Could not pin the chat') }
  }

  async function removeSession(id: string | number) {
    const sid = String(id)
    const res = await deleteSession(sid)
    if (!res.success) { toast.error(res.message || 'Could not delete the chat'); return }
    rawSessions.value = rawSessions.value.filter((s) => s.id !== sid)
    rebuildSessions()
    if (activeSessionId.value === sid) newSession()
    toast.success('Chat deleted')
  }

  async function refreshCurrent() {
    if (!activeSessionId.value || refreshing.value) return
    refreshing.value = true
    await openSession(activeSessionId.value, false)
    refreshing.value = false
    toast.success('Refreshed')
  }

  // ── Voice ─────────────────────────────────────────────────────────────────
  // Explicit actions instead of one overloaded toggle:
  //   mic     → startVoice()    begin recording
  //   stop    → stopForReview() stop, keep it, listen back before deciding
  //   discard → cancelVoice()   throw the audio away (from recording or review)
  //   Send    → send()          ship it (see send() above)
  async function startVoice() {
    if (voiceState.value === 'recording' || voiceState.value === 'review' || voiceState.value === 'processing') return
    if (composerDisabled.value) {
      if (isSessionEnded.value) toast.message('This session has ended — start a new one to keep talking.')
      else if (hardCapReached.value) toast.message('This session hit its message limit. Start a new one.')
      else if (needsVerification.value) toast.message('Verify your email to unlock the AI tutor — it comes free with your account.')
      else if (!subActive.value) toast.error('Your subscription is not active. Check Billing to reactivate it.')
      return
    }

    const granted = await acquireStream()
    if (!granted) {
      toast.error('Microphone blocked. Allow mic access in your browser, then try again.')
      return
    }

    const sid = await ensureSession()
    if (!sid) return

    await startRecording(sid, {
      onTranscript(_text) {},
      onResult(result) {
        const nowIso = new Date().toISOString()

        const userApi: ApiChatMessage = {
          id: result.userMessage?.id ?? `u-voice-${Date.now()}`,
          role: 'USER',
          type: 'VOICE',
          content: result.userMessage?.content ?? '',
          wordCount: result.userMessage?.wordCount,
          createdAt: result.userMessage?.createdAt ?? nowIso,
          evaluation: (result.evaluation as ApiChatMessage['evaluation']) ?? null,
        }
        messageEntities.value.push(userApi)
        messages.value.push({ who: 'user', text: userApi.content, time: fmtTime(userApi.createdAt), type: 'VOICE' })

        const aiText = result.assistantMessage?.content ?? ''
        const aiApi: ApiChatMessage = {
          id: result.assistantMessage?.id ?? `ai-voice-${Date.now()}`,
          role: 'ASSISTANT',
          type: 'VOICE',
          content: aiText,
          createdAt: result.assistantMessage?.createdAt ?? new Date().toISOString(),
        }
        messageEntities.value.push(aiApi)
        // audioBase64 arrives separately via onTts — push placeholder, fill it in onTts
        messages.value.push({ who: 'ai', text: '', time: fmtTime(aiApi.createdAt), type: 'VOICE' })

        nextTick(() => revealReply(aiText, result.newWords))

        loadSessions()
      },
      onTts(audioBase64) {
        // Find the last AI voice message and attach audio — bubble auto-plays it
        for (let i = messages.value.length - 1; i >= 0; i--) {
          const msg = messages.value[i]
          if (msg && msg.who === 'ai' && msg.type === 'VOICE') {
            msg.audioBase64 = audioBase64
            break
          }
        }
      },
      onError(code, message) {
        if (code === 'NO_SPEECH') toast.message("I didn't catch that — try again a bit closer to the mic.")
        else toast.error(message || 'Voice message failed.')
      },
    })
  }

  function cancelVoice() {
    if (voiceState.value !== 'recording' && voiceState.value !== 'review') return
    cancelRecording()
    toast.message('Recording discarded')
  }

  /** Stop the mic but keep the audio so it can be played back before sending. */
  function reviewVoice() {
    if (voiceState.value !== 'recording') return
    stopForReview()
  }

  /** Discard the reviewed take and immediately start a fresh one. */
  async function reRecordVoice() {
    if (voiceState.value !== 'review') return
    cancelRecording()
    await startVoice()
  }

  async function fillSuggestion(text: string) {
    input.value = text
    await send()
  }

  onMounted(async () => {
    await loadSessions()
    if (needsVerification.value) {
      toast.message('Verify your email to unlock the AI tutor — it comes free with your account.')
    } else if (!subActive.value) {
      toast.message('Your subscription is not active. Check Billing to reactivate it.')
    }
  })

  return {
    // refs
    threadRef,
    composerRef,
    input,
    search,
    // state flags
    thinking,
    sending,
    ending,
    creating,
    refreshing,
    // session data
    sessions,
    activeSessionId,
    activeSession,
    messages,
    // derived
    userInitial,
    plan,
    limits,
    subActive,
    userMessageCount,
    cefrLabel,
    accuracyLabel,
    isSessionEnded,
    hardCapReached,
    composerDisabled,
    dailyLimitReached,
    sessionEvaluation,
    activeTitle,
    pinnedList,
    todayList,
    earlierList,
    sessionTimer,
    // actions
    renameSession,
    togglePin,
    removeSession,
    needsVerification,
    needsBilling,
    newSession,
    openSession,
    send,
    startVoice,
    reviewVoice,
    reRecordVoice,
    cancelVoice,
    endCurrent,
    refreshCurrent,
    fillSuggestion,
    focusComposer,
    // voice state
    voiceState,
    isRecording,
    isReviewing,
    isTranscribing,
    micDisabled,
    canSend,
    recordingClock,
    reviewUrl,
    reviewSeconds,
    partialTranscript,
    audioStream,
  }
}
