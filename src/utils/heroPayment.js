// Helpers for sending this month's Kids Heroes receipt (US10).
import { RECEIPT_TYPES } from './receipt'

// Where a monthly receipt is stored: subscriptions/monthly/<uuid>.jpg
// submit_hero_payment only accepts exactly this shape.
export function monthlyReceiptPath(uuid, file) {
  return `subscriptions/monthly/${uuid}.${RECEIPT_TYPES[file.type]}`
}

// Refusals from submit_hero_payment (migration 20261228140000_hero_payments.sql)
const REFUSALS = {
  CL005: "This Kids Hero subscription isn't active, so a receipt can't be sent.",
  CL006: 'There is nothing to send this month.',
  CL007: "This month's receipt was already sent, so there is no need to send it again.",
  CL008: "We couldn't use this file. Please choose it again.",
}

// Returns { message, reload }.
// reload: true when the page is out of date, so its status should be fetched again.
export function heroPaymentError(code) {
  if (Object.hasOwn(REFUSALS, code ?? '')) return { message: REFUSALS[code], reload: code !== 'CL008' }
  return { message: "We couldn't send your receipt. Check your connection and try again.", reload: false }
}
