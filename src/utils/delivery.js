// Pure helpers for item offers: a donor sends the item instead of money (US13).
// The database enforces the rules for real (guard_pledge_insert in
// 20261229120000_item_donations.sql); these give friendly messages and labels.
import { deliveryDetails } from '../config/delivery'
import { formatSlipDate, todayInKL } from './slip'

export const DELIVERY_METHODS = [
  { value: 'drop_off', label: 'Drop-off', hint: 'I bring it to the home' },
  { value: 'courier', label: 'Courier', hint: 'I send it as a parcel' },
]

// How far ahead the expected date may be
export const MAX_DAYS_AHEAD = 60

// Error codes raised by the database
const CODE_GOODS_NOT_ACCEPTED = 'CL013'
const CODE_BAD_DATE = 'CL014'

// A pledge of goods? Works for rows from pledges and from get_my_donations().
export const isItemPledge = (pledge) => pledge?.pledge_type === 'item'

// 'drop_off' → "Drop-off". Unknown → shown as it is.
export const deliveryLabel = (method) => DELIVERY_METHODS.find((m) => m.value === method)?.label ?? method

// The last day a donor can choose. today: "YYYY-MM-DD".
export function lastExpectedDate(today = todayInKL()) {
  const [y, m, d] = today.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + MAX_DAYS_AHEAD)).toISOString().slice(0, 10)
}

const dateRangeError = (today) => `Choose a date from today to ${formatSlipDate(lastExpectedDate(today))}.`

// values: { method, date } from the form; date as DateField gives it.
// Returns error messages by field. Empty object = all good.
export function validateDelivery({ method, date }, today = todayInKL()) {
  const errors = {}
  if (!DELIVERY_METHODS.some((m) => m.value === method)) errors.method = 'Please choose how you will send it.'
  if (!date) errors.date = 'Please enter the expected date.'
  else if (!formatSlipDate(date)) errors.date = 'Please choose a valid date.'
  else if (date < today || date > lastExpectedDate(today)) errors.date = dateRangeError(today)
  return errors
}

// Why the database refused an item offer.
// { reason: 'not_accepted' | 'date', message } or null for any other error.
export function readDeliveryError(error, today = todayInKL()) {
  if (error?.code === CODE_GOODS_NOT_ACCEPTED) {
    return { reason: 'not_accepted', message: 'Sorry, this item can no longer be sent. You can still transfer money for it.' }
  }
  if (error?.code === CODE_BAD_DATE) return { reason: 'date', message: dateRangeError(today) }
  return null
}

// A waiting item offer whose expected date has gone by. On the day itself it is not late.
export function isPastExpected(pledge, today = todayInKL()) {
  return isItemPledge(pledge) && pledge.status === 'pending' && !!pledge.expected_date && pledge.expected_date < today
}

// Opens a WhatsApp chat with the home's contact, with the message filled in. The donor
// still has to press send. No name, email or phone number in it: the link is a web address.
export function whatsAppLink({ itemName, qty, reference }) {
  const text = `Hello ${deliveryDetails.contactShortName}, I would like to give ${qty} × ${itemName} to the home. My CareLink reference is ${reference}. Which day and time suits you?`
  return `https://wa.me/${deliveryDetails.whatsAppNumber}?text=${encodeURIComponent(text)}`
}
