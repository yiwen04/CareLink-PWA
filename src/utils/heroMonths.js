// Months for the monthly Kids Heroes gifts (US10).
// A month is always the text of its 1st day, "YYYY-MM-01", like hero_payments.period.
//
// Which status a hero has, and whether they are inactive, is worked out ONLY in the
// database (hero_month_status and hero_is_inactive). Don't repeat those rules here.
import { KL_OFFSET_MS } from './heroDates'

// The first month in the admin month picker
export const FIRST_MONTH = '2026-11-01'

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// The current month in Malaysia time: "2027-01-01"
export function currentMonth(now = new Date()) {
  const malaysia = new Date(now.getTime() + KL_OFFSET_MS) // UTC fields now hold the KL clock
  return `${malaysia.toISOString().slice(0, 7)}-01`
}

// "2027-01-01" → "January 2027". Read from the text, never through a Date,
// so the time zone cannot change the month. Unreadable text → "".
export function monthName(period) {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(period ?? '')
  const name = match && MONTH_NAMES[Number(match[2]) - 1]
  return name ? `${name} ${match[1]}` : ''
}

// Months for the admin month pickers: this month first, back to November 2026.
// firstMonth: start earlier (the Expenses and Reports pages, see expense.js).
// Never a future month (the database refuses those too, code CL010).
export function pickerMonths(now = new Date(), firstMonth = FIRST_MONTH) {
  const months = []
  let period = currentMonth(now)
  // "YYYY-MM-01" texts sort like dates, so they can be compared directly
  while (period >= firstMonth) {
    months.push(period)
    const [year, month] = period.split('-').map(Number)
    period = month === 1 ? `${year - 1}-12-01` : `${year}-${String(month - 1).padStart(2, '0')}-01`
  }
  return months
}

// Chip text and colour for each month status. The tones are the same as in
// myDonations.js: good (green), pending (yellow), bad (red), info (lavender).
const MONTH_CHIPS = {
  paid: { label: 'Paid', tone: 'good' },
  pending: { label: 'Pending', tone: 'pending' },
  not_paid: { label: 'Not paid yet', tone: 'info' },
  missed: { label: 'Missed', tone: 'bad' },
  rejected: { label: 'Not matched', tone: 'bad' },
  not_tracked: { label: 'Nothing to send', tone: 'info' },
}

// { label, tone }. An unknown or empty status never shows as paid.
export function monthStatusChip(status) {
  return Object.hasOwn(MONTH_CHIPS, status ?? '') ? MONTH_CHIPS[status] : { label: 'Unknown', tone: 'info' }
}
