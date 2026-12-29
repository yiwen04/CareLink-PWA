import { describe, expect, it } from 'vitest'
import { barWidth, confirmedPledges, formatDifference, reportFileName, reportSlices, reportWarnings } from './report'

describe('report helpers', () => {
  it('formats a difference below zero', () => {
    expect(formatDifference(179.2)).toBe('RM 179.20')
    expect(formatDifference(-1179.2)).toBe('− RM 1,179.20')
    expect(formatDifference(0)).toBe('RM 0.00')
  })

  it('adds Wishlist pledges and the General Fund only, exact to the cent', () => {
    const donations = { pledges: 0.1, general_fund: '0.20', hero_signups: 90, hero_monthly: 500 }
    expect(confirmedPledges({ donations })).toBe(0.3)
  })

  it('makes donut slices from the report, without empty categories', () => {
    const expenses = [
      { category: 'Groceries', total: 25 },
      { category: 'Utilities', total: 75 },
      { category: 'Others', total: 0 },
    ]
    expect(reportSlices({ expenses })).toEqual([
      { category: 'Utilities', total: 75, percent: 75 },
      { category: 'Groceries', total: 25, percent: 25 },
    ])
    expect(reportSlices({ expenses: [{ category: 'Others', total: 0 }] })).toEqual([])
  })

  it('makes bars relative to the biggest category', () => {
    const expenses = [{ total: 200 }, { total: 50 }, { total: 0 }]
    expect(expenses.map((e) => barWidth(e.total, expenses))).toEqual([100, 25, 0])
    expect(barWidth(0, [{ total: 0 }])).toBe(0)
  })

  it('warns only when something is left out', () => {
    expect(reportWarnings({ draft_count: 0, missing_receipt_count: 0 })).toEqual([])
    const [drafts, receipts] = reportWarnings({ draft_count: 1, missing_receipt_count: 2 })
    expect(drafts.text).toMatch(/^1 draft expense is/)
    expect(receipts.text).toMatch(/^2 confirmed donations have .*all months/)
  })

  it('names the file by month', () => {
    expect(reportFileName('2026-12-01')).toBe('CareLink-report-2026-12.pdf')
  })
})
