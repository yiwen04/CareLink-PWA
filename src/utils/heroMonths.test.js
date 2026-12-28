import { describe, it, expect } from 'vitest'
import { currentMonth, monthName, monthStatusChip, pickerMonths } from './heroMonths'

describe('currentMonth', () => {
  it('is still December one minute before midnight in Malaysia', () => {
    expect(currentMonth(new Date('2026-12-31T15:59:00Z'))).toBe('2026-12-01')
  })

  it('is January 2027 from midnight in Malaysia, although UTC is still in December', () => {
    expect(currentMonth(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01')
  })
})

describe('monthName', () => {
  it('reads the month from the text', () => {
    expect(monthName('2027-01-01')).toBe('January 2027')
    expect(monthName('2026-12-01')).toBe('December 2026')
  })

  it('is empty for text that is not a month', () => {
    for (const bad of [null, undefined, '', 'hello', '2027-13-01', '2027-00-01']) {
      expect(monthName(bad)).toBe('')
    }
  })
})

describe('pickerMonths', () => {
  it('goes across a new year, newest first, back to November 2026', () => {
    expect(pickerMonths(new Date('2027-02-10T00:00:00Z'))).toEqual([
      '2027-02-01',
      '2027-01-01',
      '2026-12-01',
      '2026-11-01',
    ])
  })

  it('adds the new month only from midnight in Malaysia, never early', () => {
    expect(pickerMonths(new Date('2026-12-31T15:59:00Z'))).toEqual(['2026-12-01', '2026-11-01'])
    expect(pickerMonths(new Date('2026-12-31T16:00:00Z'))[0]).toBe('2027-01-01')
  })

  it('handles more than one year, without gaps', () => {
    const months = pickerMonths(new Date('2028-01-15T00:00:00Z'))
    expect(months).toHaveLength(15)
    expect(new Set(months).size).toBe(15)
    expect(months.at(-1)).toBe('2026-11-01')
  })
})

describe('monthStatusChip', () => {
  it('has a label and colour for every status', () => {
    expect(monthStatusChip('paid')).toEqual({ label: 'Paid', tone: 'good' })
    expect(monthStatusChip('pending')).toEqual({ label: 'Pending', tone: 'pending' })
    expect(monthStatusChip('not_paid')).toEqual({ label: 'Not paid yet', tone: 'info' })
    expect(monthStatusChip('missed')).toEqual({ label: 'Missed', tone: 'bad' })
    expect(monthStatusChip('rejected')).toEqual({ label: 'Not matched', tone: 'bad' })
    expect(monthStatusChip('not_tracked')).toEqual({ label: 'Nothing to send', tone: 'info' })
  })

  it('never shows an unknown or empty status as paid', () => {
    for (const status of [undefined, null, '', 'PAID', 'something_new', 'constructor']) {
      expect(monthStatusChip(status)).toEqual({ label: 'Unknown', tone: 'info' })
    }
  })
})
