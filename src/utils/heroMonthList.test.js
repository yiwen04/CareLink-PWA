import { describe, it, expect } from 'vitest'
import { countByStatus, filterRows, markPaidError, monthBars, monthReceipt, readFilter, readMonth, reminderText } from './heroMonthList'

const rows = [{ month_status: 'paid' }, { month_status: 'pending' }, { month_status: 'paid' }, { month_status: 'missed' }]

describe('readMonth', () => {
  const now = new Date('2027-01-10T00:00:00Z')

  it('uses a month the picker offers', () => {
    expect(readMonth('2026-12-01', now)).toBe('2026-12-01')
  })

  it('goes back to this month for a future, too early or unreadable month', () => {
    for (const bad of ['2027-02-01', '2026-10-01', '2026-12-15', 'hello', '', null]) {
      expect(readMonth(bad, now)).toBe('2027-01-01')
    }
  })
})

describe('readFilter', () => {
  it('accepts only known filters', () => {
    expect(readFilter('pending')).toBe('pending')
    for (const bad of [null, '', 'rejected', 'constructor']) expect(readFilter(bad)).toBe('all')
  })
})

describe('countByStatus and filterRows', () => {
  it('counts every status, with 0 for the empty ones', () => {
    expect(countByStatus(rows)).toEqual({ all: 4, paid: 2, pending: 1, not_paid: 0, missed: 1 })
    expect(countByStatus([])).toEqual({ all: 0, paid: 0, pending: 0, not_paid: 0, missed: 0 })
  })

  it('keeps only the chosen status', () => {
    expect(filterRows(rows, 'paid')).toHaveLength(2)
    expect(filterRows(rows, 'not_paid')).toEqual([])
    expect(filterRows(rows, 'all')).toEqual(rows)
  })
})

describe('reminderText', () => {
  it('shows the Malaysia day', () => {
    // 17:00 UTC on 6 Jan = 1:00 am on 7 Jan in Malaysia
    expect(reminderText({ reminder_status: 'sent', reminder_sent_at: '2027-01-06T17:00:00Z' })).toBe('Reminder sent 7 Jan')
  })

  it('is empty unless the email really went out', () => {
    for (const status of ['sending', 'failed', null]) {
      expect(reminderText({ reminder_status: status, reminder_sent_at: null })).toBeNull()
    }
  })
})

describe('monthReceipt', () => {
  it('is null without a receipt number', () => {
    expect(monthReceipt({ receipt_no: null, email_status: null })).toBeNull()
    expect(monthReceipt({ receipt_no: 'CL-2027-000001', email_status: 'sent' })).toEqual({
      receipt_no: 'CL-2027-000001',
      email_status: 'sent',
    })
  })
})

describe('markPaidError', () => {
  it('explains each refusal', () => {
    expect(markPaidError('23505')).toContain('already has a payment')
    expect(markPaidError('42501')).toContain('login')
    expect(markPaidError('CL005')).toContain('no longer active')
    expect(markPaidError('CL010')).toContain('future month')
  })

  it('has a general message for anything else', () => {
    for (const code of [undefined, null, '', 'constructor']) expect(markPaidError(code)).toContain('try again')
  })
})

describe('monthBars', () => {
  const month = (period, statuses) => ({ period, counts: countByStatus(statuses.map((month_status) => ({ month_status }))) })

  it('leaves out months with no heroes, oldest first, and finds the fullest month', () => {
    const { bars, most } = monthBars([
      month('2027-01-01', ['paid', 'pending']),
      month('2026-12-01', ['paid', 'missed', 'missed']),
      month('2026-11-01', []),
    ])
    expect(bars.map((b) => b.period)).toEqual(['2026-12-01', '2027-01-01'])
    expect(bars[0].counts).toEqual({ all: 3, paid: 1, pending: 0, not_paid: 0, missed: 2 })
    expect(most).toBe(3)
  })

  it('has no bars when nobody is tracked', () => {
    expect(monthBars([month('2026-11-01', [])])).toEqual({ bars: [], most: 0 })
    expect(monthBars([])).toEqual({ bars: [], most: 0 })
  })
})
