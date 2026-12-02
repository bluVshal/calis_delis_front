import i18n, { locale } from './i18n/index.js'

// The bakery is in Mauritius, so times always show in Mauritius time,
// whatever time zone the visitor's device is in.
const TIME_ZONE = 'Indian/Mauritius'

// Formatters are costly to create, so each language's are made once.
const formatters = new Map()
function formatter(name) {
  const loc = locale()
  if (!formatters.has(loc)) {
    formatters.set(loc, {
      day: new Intl.DateTimeFormat(loc, { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' }),
      shortDay: new Intl.DateTimeFormat(loc, { timeZone: TIME_ZONE, weekday: 'short', day: 'numeric', month: 'short' }),
      time: new Intl.DateTimeFormat(loc, { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' }),
      date: new Intl.DateTimeFormat(loc, { timeZone: TIME_ZONE, day: 'numeric', month: 'long' }),
    })
  }
  return formatters.get(loc)[name]
}

/** 2500 → "Rs 25", 4550 → "Rs 45.50" (or "Rs 45,50" in French) */
export function money(cents) {
  const rupees = cents / 100
  return `Rs ${rupees.toLocaleString(locale(), { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`
}

// 'YYYY-MM-DD' dates are calendar days in Mauritius; noon there keeps them on the right day.
const fromDate = (date) => new Date(`${date}T12:00:00+04:00`)

export const day = (date) => formatter('day').format(fromDate(date))
export const shortDay = (date) => formatter('shortDay').format(fromDate(date))
export const time = (iso) => formatter('time').format(new Date(iso))
/** The last day before a moment that ends at midnight: an offer ending at 1 Jan 00:00 → "31 December". */
export const lastDay = (endsAt) => formatter('date').format(new Date(new Date(endsAt).getTime() - 1))
export const pickupWindow = (startsAt, endsAt) => `${time(startsAt)}–${time(endsAt)}`

export function notice(hours) {
  if (hours >= 24) return i18n.t('format.noticeDays', { count: hours / 24 })
  return i18n.t('format.eveningBefore')
}

export const statusLabel = (status) => i18n.t(`status.${status}`)
