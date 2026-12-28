import { describe, expect, it } from 'vitest'
import { barWidth, formatDifference, reportFileName, reportWarnings } from './report'

describe('report helpers', () => {
  it('formats a difference below zero', () => {
    expect(formatDifference(179.2)).toBe('RM 179.20')
    expect(formatDifference(-1179.2)).toBe('− RM 1,179.20')
    expect(formatDifference(0)).toBe('RM 0.00')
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
