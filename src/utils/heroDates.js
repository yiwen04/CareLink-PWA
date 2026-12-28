// Month maths in Malaysia time, shared by the badges and the monthly gifts.
// If a day does not exist in a month (e.g. 31st in February), its last day is used.

export const KL_OFFSET_MS = 8 * 60 * 60 * 1000 // Malaysia is UTC+8 all year (no daylight saving)

// Add n months to a date whose UTC fields hold Malaysia wall-clock time
export function addMonths(shifted, n, day) {
  const d = new Date(shifted)
  d.setUTCDate(1) // avoid "Jan 31 + 1 month = Mar 3" overflow
  d.setUTCMonth(d.getUTCMonth() + n)
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, lastDay))
  return d
}
