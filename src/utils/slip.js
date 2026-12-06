// Helpers for the AI slip details (columns slip_* on pledges / subscriptions,
// filled in by the read-slip Edge Function).

// Same 200-character cap the Edge Function uses
export const SLIP_TEXT_MAX = 200

// Supabase may send numeric columns as text ("100.00"), so convert first.
// Returns a number, or null if there is no usable amount.
function toAmount(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

// Compare the slip amount with what we expect.
// 'match'    → differs by RM0.01 or less
// 'mismatch' → differs by more than RM0.01
// null       → can't compare (no slip amount, or no expected amount)
export function slipMatch(slipAmount, expected) {
  const slip = toAmount(slipAmount)
  const want = toAmount(expected)
  if (slip === null || want === null) return null
  // Work in cents so 0.1 + 0.2 style rounding can't cause a false mismatch
  return Math.abs(Math.round(slip * 100) - Math.round(want * 100)) > 1 ? 'mismatch' : 'match'
}

// The chip on the "Donations waiting" list.
// 'match' / 'mismatch' once the slip was read and the amount can be compared,
// 'unread' for pending / failed / none (or a read slip without an amount),
// 'read' when it was read but there is no expected amount to compare with.
export function slipChip(row, expected) {
  if (row?.slip_read_status !== 'done') return 'unread'
  if (toAmount(row.slip_amount) === null) return 'unread'
  return slipMatch(row.slip_amount, expected) ?? 'read'
}

// "2026-11-15" → "15/11/2026". Anything else → null.
export function formatSlipDate(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null
}

// Today as "YYYY-MM-DD" in Malaysia time (for the date input's max and the check)
export function todayInKL(now = new Date()) {
  // en-CA formats dates as YYYY-MM-DD
  return now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' })
}

// Check the admin's manual correction.
// values: { amount, date, reference, bank } as typed (strings).
// Returns { errors, row }: errors is {} when OK; row is ready for supabase .update().
export function validateSlipEdit(values, today = todayInKL()) {
  const errors = {}
  const amountText = String(values.amount ?? '').trim()
  const amount = Number(amountText)

  if (!amountText) errors.amount = 'Please enter the amount.'
  else if (!Number.isFinite(amount) || amount <= 0) errors.amount = 'The amount must be more than 0.'
  else if (!/^\d+(\.\d{1,2})?$/.test(amountText)) errors.amount = 'Use at most 2 decimal places, e.g. 50.00.'
  else if (amount >= 100_000_000) errors.amount = 'This amount is too large.'

  const date = String(values.date ?? '').trim()
  if (date && !formatSlipDate(date)) errors.date = 'Please choose a valid date.'
  else if (date && date > today) errors.date = "The date can't be in the future."

  const reference = String(values.reference ?? '').trim()
  const bank = String(values.bank ?? '').trim()
  if (reference.length > SLIP_TEXT_MAX) errors.reference = `Keep it under ${SLIP_TEXT_MAX} characters.`
  if (bank.length > SLIP_TEXT_MAX) errors.bank = `Keep it under ${SLIP_TEXT_MAX} characters.`

  return {
    errors,
    row: {
      slip_amount: Object.keys(errors).length ? null : Math.round(amount * 100) / 100,
      slip_date: date || null,
      slip_reference: reference || null,
      slip_bank: bank || null,
    },
  }
}
