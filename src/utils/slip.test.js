import { describe, expect, it } from 'vitest'
import { formatSlipDate, slipChip, slipMatch, todayInKL, validateSlipEdit } from './slip'

describe('slipMatch', () => {
  it('matches within RM0.01, including text amounts from Supabase', () => {
    expect(slipMatch('100.00', 100)).toBe('match')
    expect(slipMatch(100.01, 100)).toBe('match')
    expect(slipMatch(0.3, 0.1 + 0.2)).toBe('match')
  })

  it('flags a difference of more than RM0.01', () => {
    expect(slipMatch(100.02, 100)).toBe('mismatch')
    expect(slipMatch('50.00', '30.00')).toBe('mismatch')
  })

  it('returns null when either amount is missing', () => {
    expect(slipMatch(null, 100)).toBeNull()
    expect(slipMatch(100, null)).toBeNull()
    expect(slipMatch('', 100)).toBeNull()
  })
})

describe('slipChip', () => {
  it('is unread unless the slip was read with an amount', () => {
    expect(slipChip({ slip_read_status: 'pending' }, 50)).toBe('unread')
    expect(slipChip({ slip_read_status: 'failed' }, 50)).toBe('unread')
    expect(slipChip({ slip_read_status: 'none' }, 50)).toBe('unread')
    expect(slipChip({ slip_read_status: 'done', slip_amount: null }, 50)).toBe('unread')
  })

  it('compares a read slip with the expected amount', () => {
    expect(slipChip({ slip_read_status: 'done', slip_amount: '50.00' }, 50)).toBe('match')
    expect(slipChip({ slip_read_status: 'done', slip_amount: '30.00' }, 50)).toBe('mismatch')
    expect(slipChip({ slip_read_status: 'done', slip_amount: '30.00' }, null)).toBe('read')
  })
})

describe('formatSlipDate', () => {
  it('turns ISO into DD/MM/YYYY', () => {
    expect(formatSlipDate('2026-11-15')).toBe('15/11/2026')
    expect(formatSlipDate(null)).toBeNull()
    expect(formatSlipDate('15/11/2026')).toBeNull()
  })
})

describe('todayInKL', () => {
  it('uses Malaysia time (UTC+8)', () => {
    // 20:00 UTC on 30 Nov is already 1 Dec in Kuala Lumpur
    expect(todayInKL(new Date('2026-11-30T20:00:00Z'))).toBe('2026-12-01')
  })
})

describe('validateSlipEdit', () => {
  const today = '2026-12-06'
  const ok = { amount: '50.00', date: '2026-12-01', reference: ' REF1 ', bank: 'Test Bank' }

  it('accepts good values and builds the update row', () => {
    const { errors, row } = validateSlipEdit(ok, today)
    expect(errors).toEqual({})
    expect(row).toEqual({ slip_amount: 50, slip_date: '2026-12-01', slip_reference: 'REF1', slip_bank: 'Test Bank' })
  })

  it('allows an empty date, reference and bank', () => {
    const { errors, row } = validateSlipEdit({ amount: '10' }, today)
    expect(errors).toEqual({})
    expect(row).toEqual({ slip_amount: 10, slip_date: null, slip_reference: null, slip_bank: null })
  })

  it('rejects a missing, zero, negative or 3-decimal amount', () => {
    expect(validateSlipEdit({ ...ok, amount: '' }, today).errors.amount).toBeTruthy()
    expect(validateSlipEdit({ ...ok, amount: '0' }, today).errors.amount).toBeTruthy()
    expect(validateSlipEdit({ ...ok, amount: '-5' }, today).errors.amount).toBeTruthy()
    expect(validateSlipEdit({ ...ok, amount: '1.005' }, today).errors.amount).toBeTruthy()
  })

  it('rejects a future date but allows today', () => {
    expect(validateSlipEdit({ ...ok, date: '2026-12-07' }, today).errors.date).toBeTruthy()
    expect(validateSlipEdit({ ...ok, date: today }, today).errors.date).toBeUndefined()
  })
})
