// Helpers for the admin "Kids Heroes" page (US10): one row per hero for one month.
// The rows come from get_hero_month(), which already works out each status.
import { pickerMonths } from './heroMonths'

// The filter buttons, in order. "all" is the default.
export const MONTH_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'paid', label: 'Paid' },
  { id: 'pending', label: 'Pending' },
  { id: 'not_paid', label: 'Not paid' },
  { id: 'missed', label: 'Missed' },
]

// The month from the address (?month=2027-01-01), or this month when it is missing,
// unreadable, before the first month or in the future.
export function readMonth(asked, now = new Date()) {
  const months = pickerMonths(now)
  return months.includes(asked) ? asked : months[0]
}

// The filter from the address (?show=pending), or "all"
export function readFilter(asked) {
  return MONTH_FILTERS.some((f) => f.id === asked) ? asked : 'all'
}

// [{ month_status: 'paid' }, …] → { all: 1, paid: 1, pending: 0, not_paid: 0, missed: 0 }
export function countByStatus(rows) {
  return Object.fromEntries(MONTH_FILTERS.map(({ id }) => [id, filterRows(rows, id).length]))
}

// For the bars: the months that have heroes, oldest first, and the most heroes in one
// month (= the full width). months: [{ period, counts }], counts from countByStatus().
export function monthBars(months) {
  const bars = months.filter((m) => m.counts.all > 0).sort((a, b) => a.period.localeCompare(b.period))
  return { bars, most: Math.max(0, ...bars.map((m) => m.counts.all)) }
}

export function filterRows(rows, filter) {
  return filter === 'all' ? rows : rows.filter((row) => row.month_status === filter)
}

// "Reminder sent 7 Jan" (the Malaysia day), or null when no reminder has gone out
export function reminderText(row) {
  if (row.reminder_status !== 'sent' || !row.reminder_sent_at) return null
  const day = new Date(row.reminder_sent_at).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kuala_Lumpur',
  })
  return `Reminder sent ${day}`
}

// The e-receipt in the shape ReceiptChip needs, or null when there is none
export function monthReceipt(row) {
  return row.receipt_no ? { receipt_no: row.receipt_no, email_status: row.email_status } : null
}

// Refusals when an admin marks a month as paid (migration 20261228140000_hero_payments.sql)
const REFUSALS = {
  23505: 'This month already has a payment. Close this to see the latest.',
  42501: 'Your login has expired. Log in again, then try again.',
  CL005: 'This Kids Hero is no longer active. Close this to see the latest.',
  CL010: "A future month can't be marked as paid.",
}

export function markPaidError(code) {
  if (Object.hasOwn(REFUSALS, code ?? '')) return REFUSALS[code]
  return "Couldn't save. Check your connection and try again."
}

// The words on a row's button: each status opens its own pop-up
export function monthAction(status) {
  if (status === 'pending') return 'Check'
  if (status === 'paid') return 'Open'
  return 'Mark as paid' // not_paid and missed
}
