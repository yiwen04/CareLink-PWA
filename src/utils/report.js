// Helpers for the monthly report (US05). All totals come from the database function
// get_monthly_report, for the page and the PDF alike. Never add them up again here
// (one exception: confirmedPledges).
import { categoryTotals } from './expense'
import { formatRM } from './format'

export const DONATION_TYPES = [
  { id: 'pledges', label: 'Wishlist pledges' },
  { id: 'general_fund', label: 'General Fund' },
  { id: 'hero_signups', label: 'Kids Heroes sign-ups' },
  { id: 'hero_monthly', label: 'Kids Heroes monthly gifts' },
]

// -179.2 → "− RM 179.20". Donations minus expenses can be below zero.
export function formatDifference(amount) {
  return Number(amount) < 0 ? `− ${formatRM(-amount)}` : formatRM(amount)
}

// This month's confirmed pledges in RM, for the Overview page: Wishlist pledges plus the
// General Fund. The database has no total for just these two. In cents, so it stays exact.
export function confirmedPledges({ donations }) {
  const cents = (amount) => Math.round(Number(amount) * 100)
  return (cents(donations.pledges) + cents(donations.general_fund)) / 100
}

// The donut's slices from a report. categoryTotals() counts only confirmed rows. The report
// holds nothing else, but doesn't say so, so the status is added here.
export function reportSlices({ expenses }) {
  return categoryTotals(expenses.map((e) => ({ ...e, status: 'confirmed' })))
}

// Bar length in % of the biggest category. Nothing spent = no bar.
export function barWidth(total, expenses) {
  const biggest = Math.max(0, ...expenses.map((e) => e.total))
  return biggest > 0 ? (total / biggest) * 100 : 0
}

// What still needs attention before the report is complete: [{ id, text }], maybe empty
export function reportWarnings(report) {
  const warnings = []
  const { draft_count: drafts, missing_receipt_count: missing } = report
  if (drafts > 0) {
    warnings.push({
      id: 'drafts',
      text: `${drafts} draft ${drafts === 1 ? 'expense is' : 'expenses are'} not counted (this month or without a date).`,
    })
  }
  if (missing > 0) {
    warnings.push({
      id: 'receipts',
      text: `${missing} confirmed ${missing === 1 ? 'donation has' : 'donations have'} no e-receipt, so ${
        missing === 1 ? 'it is' : 'they are'
      } not counted (all months).`,
    })
  }
  return warnings
}

// "2026-12-01" → "CareLink-report-2026-12.pdf"
export function reportFileName(period) {
  return `CareLink-report-${period.slice(0, 7)}.pdf`
}
