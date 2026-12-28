// Pure helpers for expense-report (no Deno or network code), so Vitest can test them.
import { formatRM } from '../issue-receipt/receipt.ts'

// The answer of get_monthly_report (20261229090000_expenses.sql)
export type MonthlyReport = {
  month: string // "2026-12-01"
  is_current: boolean
  donations: { pledges: number; general_fund: number; hero_signups: number; hero_monthly: number }
  donations_total: number
  expenses: { category: string; total: number }[]
  expenses_total: number
  difference: number
  draft_count: number
  missing_receipt_count: number
}

export const DONATION_LABELS: [keyof MonthlyReport['donations'], string][] = [
  ['pledges', 'Wishlist pledges'],
  ['general_fund', 'General Fund'],
  ['hero_signups', 'Kids Heroes sign-ups'],
  ['hero_monthly', 'Kids Heroes monthly gifts'],
]

// The request body must be { month: '2026-12-01' } (the 1st of a month, from 2020).
// Returns the month, or null. The database refuses future months.
export function parseMonth(body: unknown): string | null {
  const month = (body as { month?: unknown } | null)?.month
  return typeof month === 'string' && /^20[2-9]\d-(0[1-9]|1[0-2])-01$/.test(month) ? month : null
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// "2026-12-01" → "December 2026". Read from the text, so no time zone can change it.
export function monthTitle(month: string): string {
  return `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`
}

// Part of the total: "26.3%". "-" when nothing was spent.
export function share(amount: number, total: number): string {
  return total > 0 ? `${((amount / total) * 100).toFixed(1)}%` : '-'
}

// Like formatRM, but also below zero: "- RM 50.00"
export function formatSigned(amount: number): string {
  return amount < 0 ? `- ${formatRM(-amount)}` : formatRM(amount)
}
