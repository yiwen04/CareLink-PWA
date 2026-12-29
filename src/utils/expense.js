// Rules and small helpers for expenses (US05).
// The database checks the same rules again (20261229090000_expenses.sql).
import { currentMonth, FIRST_MONTH, pickerMonths } from './heroMonths'
import { formatSlipDate, todayInKL } from './slip'

export const CATEGORIES = [
  'Groceries',
  'Utilities',
  'Therapy & Medical',
  'Maintenance',
  'Rent & Salaries',
  'Education',
  'Others',
]
export const VENDOR_MAX = 120
export const NOTE_MAX = 300
export const OLDEST_DATE = '2020-01-01'

// The fields the AI can fill in. note is only ever typed.
export const AI_FIELDS = ['vendor', 'expense_date', 'total', 'category']

// Database row (or null for a new expense) → what the form shows. Inputs hold strings.
export function toFormValues(expense) {
  return {
    vendor: expense?.vendor ?? '',
    expense_date: expense?.expense_date ?? '',
    total: expense?.total != null ? Number(expense.total).toFixed(2) : '',
    category: expense?.category ?? '',
    note: expense?.note ?? '',
  }
}

// Check the form. confirm: true when pressing Confirm (everything but the note is
// needed), false for "Save as draft" (empty is fine, wrong is not).
// Returns { errors, row }: errors is {} when OK; row is ready for Supabase.
export function validateExpense(values, { confirm = false, today = todayInKL() } = {}) {
  const errors = {}
  const vendor = values.vendor.trim()
  const date = values.expense_date.trim()
  const total = values.total.trim()
  const note = values.note.trim()

  if (!vendor && confirm) errors.vendor = 'Please enter the vendor.'
  else if ([...vendor].length > VENDOR_MAX) errors.vendor = `Keep it under ${VENDOR_MAX} characters.`

  if (!date && confirm) errors.expense_date = 'Please choose the receipt date.'
  else if (date && !formatSlipDate(date)) errors.expense_date = 'Please choose a valid date.'
  else if (date && date > today) errors.expense_date = "The receipt date can't be in the future."
  else if (date && date < OLDEST_DATE) errors.expense_date = "The receipt date can't be before 1 Jan 2020."

  if (!total && confirm) errors.total = 'Please enter the total.'
  else if (total && !/^\d+(\.\d{1,2})?$/.test(total)) {
    errors.total = 'Enter an amount with at most 2 decimal places, e.g. 50.00.'
  } else if (total && Number(total) <= 0) errors.total = 'The total must be more than 0.'
  else if (total && Number(total) >= 100_000_000) errors.total = 'This total is too large.'

  if (!values.category && confirm) errors.category = 'Please choose a category.'
  if ([...note].length > NOTE_MAX) errors.note = `Keep it under ${NOTE_MAX} characters.`

  return {
    errors,
    row: {
      vendor: vendor || null,
      expense_date: date || null,
      total: total && !errors.total ? Number(total) : null,
      category: values.category || null,
      note: note || null,
    },
  }
}

// A warning only: a receipt dated more than 12 months ago is often a misread year
export function isOldDate(date, today = todayInKL()) {
  if (!formatSlipDate(date)) return false
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}` // texts sort like dates
  return date < yearAgo
}

// Same shop, whatever the capitals or spaces?
export function sameVendor(a, b) {
  const tidy = (text) => (text ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
  return tidy(a) !== '' && tidy(a) === tidy(b)
}

// Would "Read again" replace something a person typed? typed: the form's unsaved changes.
export function hasTypedValues(expense, typed) {
  if (AI_FIELDS.some((field) => field in typed)) return true
  if (expense.corrected) return true
  // Values that did not come from the AI were typed and saved earlier
  return expense.read_status !== 'done' && AI_FIELDS.some((field) => expense[field] != null)
}

// After a reading: keep the admin's unsaved typing, except what they agreed to replace.
// typed: now. replaceable: what was typed when they pressed "Read again" ({} for the
// first reading). read: the values the AI found (null = not found).
export function typedAfterReading(typed, replaceable, read) {
  return Object.fromEntries(
    Object.entries(typed).filter(
      ([field, value]) => read[field] == null || !(field in replaceable) || replaceable[field] !== value,
    ),
  )
}

// Where a new receipt is stored in the 'expense-receipts' bucket.
// extension: from RECEIPT_TYPES (receipt.js), so always one the database accepts.
export function expenseReceiptPath(extension, id = crypto.randomUUID()) {
  return `${id}/receipt.${extension}`
}

// Friendly text for a refused save, delete or "move back to draft"
const REFUSALS = {
  CL011: 'This expense is confirmed and locked. Refresh the page to see the latest.',
  CL012: "The receipt date can't be in the future.",
  23514: 'Some details are missing or not allowed. Please check them.',
  42501: 'Your login has expired. Log in again, then try again.',
}

export function expenseError(code, fallback = "Couldn't save. Check your connection and try again.") {
  return Object.hasOwn(REFUSALS, code ?? '') ? REFUSALS[code] : fallback
}

// ---------- Months and lists ----------

// Months for the Expenses and Reports pickers, newest first: back to the oldest
// expense, or November 2026. asked: the month in the address, always included.
export function expenseMonths(oldestDate, asked, now = new Date()) {
  const months = [FIRST_MONTH, asked]
  if (oldestDate) months.push(`${oldestDate.slice(0, 7)}-01`)
  return pickerMonths(now, months.filter(Boolean).sort()[0])
}

// The month from the address (?month=2026-12-01), or this month when it is missing,
// unreadable, in the future or before 2020
export function readExpenseMonth(asked, now = new Date()) {
  const valid = /^\d{4}-(0[1-9]|1[0-2])-01$/.test(asked ?? '')
  return valid && asked >= OLDEST_DATE && asked <= currentMonth(now) ? asked : currentMonth(now)
}

// The first day of the next month: "2026-12-01" → "2027-01-01"
export function nextMonth(period) {
  const [year, month] = period.split('-').map(Number)
  return month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`
}

// Total of the confirmed expenses in a list. In cents, so 0.1 + 0.2 stays exact.
export function confirmedTotal(expenses) {
  const cents = expenses
    .filter((e) => e.status === 'confirmed')
    .reduce((sum, e) => sum + Math.round(Number(e.total) * 100), 0)
  return cents / 100
}

// ---------- Donut: confirmed expenses by category ----------

// [{ category, total, percent }], biggest first, without empty categories.
// In cents, so the totals add up to exactly confirmedTotal(). percent is not rounded.
export function categoryTotals(expenses) {
  const cents = new Map()
  for (const { status, category, total } of expenses) {
    if (status !== 'confirmed') continue
    cents.set(category, (cents.get(category) ?? 0) + Math.round(Number(total) * 100))
  }
  const all = [...cents.values()].reduce((sum, c) => sum + c, 0)
  return [...cents]
    .filter(([, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([category, c]) => ({ category, total: c / 100, percent: (c / all) * 100 }))
}

// 42.4 → "42%". Never "0%" for a tiny share, or "100%" when there are other categories.
export function percentText(percent) {
  if (percent < 1) return '<1%'
  if (percent < 100 && Math.round(percent) === 100) return '>99%'
  return `${Math.round(percent)}%`
}

// Where each slice is drawn on the ring, in % of the ring: [{ category, start, size }].
// Slices under `min` are drawn as `min` so they stay visible, and the others shrink to
// make room. Only for drawing: always write the real percent.
export function donutArcs(slices, min = 2.5) {
  const small = new Set()
  let scale = 1
  // Shrinking can push another slice under min, so repeat until nothing changes
  for (let before = -1; before !== small.size; ) {
    before = small.size
    const big = slices.filter((s) => !small.has(s))
    scale = (100 - small.size * min) / big.reduce((sum, s) => sum + s.percent, 0)
    for (const s of big) if (s.percent * scale < min) small.add(s)
  }
  let start = 0
  return slices.map((s) => {
    const arc = { category: s.category, start, size: small.has(s) ? min : s.percent * scale }
    start += arc.size
    return arc
  })
}
