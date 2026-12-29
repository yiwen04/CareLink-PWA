// DD/MM/YYYY in the box ↔ YYYY-MM-DD in the form and the database (see DateField.jsx).
import { formatSlipDate } from './slip'

export const DATE_ERROR = 'Please choose a valid date.'

const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

function daysInMonth(year, month) {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

// "05/12/2026" or "5/12/2026" → "2026-12-05".
// Unfinished or impossible (31/02/2026) → null. Never guesses another date.
export function textToDate(text) {
  const m = /^(\d{1,2})\/(\d{1,2})\/([1-9]\d{3})$/.exec(text)
  if (!m) return null
  const [day, month, year] = m.slice(1).map(Number)
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
}

// "2026-12-05" → "05/12/2026". Anything else is text that is not a date (yet): shown as it is.
export const dateToText = (value) => formatSlipDate(value) ?? value

// The value to keep for what is in the box: the date, or the text itself when it is not
// one. The form checks then refuse that text, so it can't be saved as empty.
export const textToValue = (text) => textToDate(text) ?? text

// Empty is fine: whether a date is needed is up to the form.
export const isWrongDate = (value) => value !== '' && textToDate(dateToText(value)) === null

// Tidy what was typed or pasted: "05122026" → "05/12/2026", "5-12-2026" → "5/12/2026".
// atEnd: false when typing in the middle; then no slashes are added, so the cursor stays put.
export function tidyDateText(text, atEnd = true) {
  const compact = text.replace(/\s/g, '')
  const pasted = formatSlipDate(compact) // a pasted YYYY-MM-DD
  if (pasted) return pasted
  // No "-" may stay: unfinished text must never look like a stored date
  const tidy = compact.replace(/[-.]/g, '/')
  if (!atEnd) return tidy
  return tidy.replace(/^(\d\d)(\d)/, '$1/$2').replace(/^(\d\d?\/\d\d)(\d)/, '$1/$2')
}
