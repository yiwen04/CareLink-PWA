// Pure helpers for official e-receipts (US04). No Supabase here, so they are
// easy to test. The calls themselves live in src/lib/receipts.js.

// Which donation statuses can have an e-receipt. Keep in sync with ELIGIBLE in
// supabase/functions/issue-receipt/receipt.ts.
const ELIGIBLE = {
  pledge: ['confirmed', 'redirected'],
  subscription: ['active'],
  hero_payment: ['paid'], // a monthly gift (US10); the sign-up month uses 'subscription'
}

// true if a donation with this status should show a receipt section.
// pledgeType: pledges only. Goods never get a receipt: no money was received (US13).
export function canHaveReceipt(sourceType, status, pledgeType) {
  if (sourceType === 'pledge' && pledgeType === 'item') return false
  return ELIGIBLE[sourceType]?.includes(status) ?? false
}

// A friendly message for a failed issue-receipt call.
// httpStatus: the HTTP status (401, 403, …) or null when the request never
// got an answer (offline, blocked). code: the function's { error } value, if any.
export function receiptErrorMessage(httpStatus, code) {
  if (httpStatus == null) return "Couldn't reach the receipt service. Check your connection and try again."
  if (httpStatus === 401) return 'Your login has expired. Log in again, then try again.'
  if (httpStatus === 403) return 'Only admins can issue receipts.'
  if (httpStatus === 409 && code === 'receipt_in_progress') {
    return 'This receipt is being created right now. Wait a minute, then refresh.'
  }
  if (httpStatus === 409) return 'This donation is not confirmed, so it cannot get a receipt.'
  if (httpStatus === 422) return 'Amount unknown – set the slip amount, then press Issue receipt.'
  if (httpStatus === 404) return 'This donation was not found.'
  return 'Something went wrong while issuing the receipt. Try again in a moment.'
}

// The message shown on "Donations waiting" after Confirm / Redirect / Activate.
// result: what issueReceipt() returned: { data } or { error, status }.
export function approvalMessage(result) {
  if (result?.data) {
    const no = result.data.receipt_no
    if (result.data.email_status === 'sent') return `Approved. Receipt ${no} emailed to the donor.`
    return `Approved. Receipt ${no} created but the email failed – use Resend.`
  }
  if (result?.status === 422) {
    return 'Approved. Receipt not issued: amount unknown – set the slip amount, then press Issue receipt.'
  }
  return 'Approved. Receipt not issued – press Issue receipt to try again.'
}

// Added after "Confirmed …" / "Marked … as paid" on the admin Kids Heroes page (US10).
// result: what issueReceipt() returned. The gift is saved whatever happened here.
export function giftReceiptNote(result) {
  if (!result?.data) return "The e-receipt wasn't issued. Open this gift and press Issue receipt."
  const { receipt_no: no, email_status: status } = result.data
  if (status === 'sent') return `Receipt ${no} emailed to the donor.`
  return `Receipt ${no} was made, but the email failed. Open this gift and press Resend.`
}

// The message shown in the receipt section after Issue receipt / Resend worked.
export function actionResultMessage(data) {
  if (data.email_status === 'sent') return `Receipt ${data.receipt_no} emailed to the donor.`
  return `Receipt ${data.receipt_no} saved, but the email failed. Try Resend.`
}

// 0 → "Not emailed yet", 1 → "Sent 1 time", 3 → "Sent 3 times"
export function sentTimesText(count) {
  const n = Number(count) || 0
  if (n === 0) return 'Not emailed yet'
  return `Sent ${n} ${n === 1 ? 'time' : 'times'}`
}
