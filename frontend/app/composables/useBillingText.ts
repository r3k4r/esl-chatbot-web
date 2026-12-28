import { toast } from 'vue-sonner'
import type { IntervalMonths, PlanId } from '~/common/types/subscription-types'

// Browsers don't ship Central Kurdish (ckb) dates, so the months are written out here.
const MONTHS_KU = [
  'کانوونی دووەم', 'شوبات', 'ئازار', 'نیسان', 'ئایار', 'حوزەیران',
  'تەممووز', 'ئاب', 'ئەیلوول', 'تشرینی یەکەم', 'تشرینی دووەم', 'کانوونی یەکەم',
]

const PLAN_FEATURES: Record<PlanId, string> = { FREE: 'starter', GOLD: 'gold', PREMIUM: 'premium' }

/**
 * Words, money and dates for the Billing page, the one dashboard page that also comes in
 * Kurdish. Same language setting as the public site (useLocale), words under `billing`
 * in i18n/locales.
 */
export function useBillingText() {
  const { locale, locales, dir, htmlLang, t: translate, ta, setLocale } = useLocale()
  const isKurdish = computed(() => locale.value === 'ku')

  const t = (key: string, values: Record<string, string> = {}) => translate(`billing.${key}`, values)

  const number = (value: number | string) => isKurdish.value
    ? String(value).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!).replaceAll(',', '٬')
    : String(value)
  const percent = (value: number) => `${number(value)}${isKurdish.value ? '٪' : '%'}`
  const money = (amount: number) => t('money', { amount: number(amount.toLocaleString('en-US')) })

  function date(iso: string | null, withYear = true) {
    if (!iso) return '-'
    const d = new Date(iso)
    if (!isKurdish.value) {
      return d.toLocaleDateString('en-IQ', { year: withYear ? 'numeric' : undefined, month: 'short', day: 'numeric' })
    }
    return number(`${d.getDate()}ی ${MONTHS_KU[d.getMonth()]}${withYear ? `ی ${d.getFullYear()}` : ''}`)
  }

  function dateTime(iso: string) {
    const time = new Date(iso).toLocaleTimeString(isKurdish.value ? 'en-GB' : 'en-IQ', { hour: '2-digit', minute: '2-digit' })
    return t('dateTime', { date: date(iso, false), time: number(time) })
  }

  const planName = (plan: PlanId) => t(`plans.${plan}`)
  const planFeatures = (plan: PlanId) => ta(`pricing.plans.${PLAN_FEATURES[plan]}.features`)
  const interval = (months: IntervalMonths) => t(`intervals.m${months}`)
  const intervalShort = (months: IntervalMonths) => t(`intervalsShort.m${months}`)

  // The server answers in English, so its own words are only shown on the English page.
  const serverText = (message: string | undefined, key: string) => (!isKurdish.value && message) || t(key)

  // Toasts sit outside the page, so they need their own direction and font.
  const toastOptions = () => isKurdish.value
    ? { style: { direction: 'rtl' as const, fontFamily: 'Vazirmatn, "Segoe UI", Tahoma, sans-serif' } }
    : undefined
  const notify = {
    success: (message: string) => toast.success(message, toastOptions()),
    error: (message: string) => toast.error(message, toastOptions()),
  }

  return {
    locale, locales, dir, htmlLang, setLocale, t, ta, number, percent, money, date, dateTime,
    planName, planFeatures, interval, intervalShort, serverText, notify,
  }
}
