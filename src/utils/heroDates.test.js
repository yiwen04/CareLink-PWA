import { describe, it, expect } from 'vitest'
import { addMonths } from './heroDates'

// Helper: a date whose UTC fields hold the Malaysia clock, plus n months
const add = (date, n, day) => addMonths(new Date(`${date}T02:00:00Z`), n, day).toISOString().slice(0, 10)

describe('addMonths', () => {
  it('keeps the same day', () => {
    expect(add('2026-11-15', 1, 15)).toBe('2026-12-15')
  })

  it('goes across a new year', () => {
    expect(add('2026-12-15', 1, 15)).toBe('2027-01-15')
  })

  it('uses the last day when the month is shorter', () => {
    expect(add('2027-01-31', 1, 31)).toBe('2027-02-28')
    expect(add('2028-01-31', 1, 31)).toBe('2028-02-29')
  })

  it('goes back to the original day after a short month', () => {
    expect(add('2027-01-31', 2, 31)).toBe('2027-03-31')
  })
})
