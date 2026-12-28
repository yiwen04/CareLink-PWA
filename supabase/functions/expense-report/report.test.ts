import { describe, expect, it } from 'vitest'
import { formatSigned, monthTitle, parseMonth, share } from './report'

describe('expense-report helpers', () => {
  it('parseMonth accepts only the 1st of a month from 2020', () => {
    expect(parseMonth({ month: '2026-12-01' })).toBe('2026-12-01')
    for (const month of ['2026-12-02', '2026-13-01', '2019-12-01', '2026-12', 202612, null]) {
      expect(parseMonth({ month })).toBeNull()
    }
    expect(parseMonth(null)).toBeNull()
  })

  it('names the month', () => {
    expect(monthTitle('2026-01-01')).toBe('January 2026')
    expect(monthTitle('2026-12-01')).toBe('December 2026')
  })

  it('works out shares, also for an empty month', () => {
    expect(share(10.8, 41.1)).toBe('26.3%')
    expect(share(0, 41.1)).toBe('0.0%')
    expect(share(0, 0)).toBe('-')
  })

  it('formats amounts below zero', () => {
    expect(formatSigned(-1234.5)).toBe('- RM 1,234.50')
    expect(formatSigned(0)).toBe('RM 0.00')
  })
})
