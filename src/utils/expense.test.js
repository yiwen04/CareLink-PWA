import { describe, expect, it } from 'vitest'
import {
  confirmedTotal,
  expenseError,
  expenseMonths,
  expenseReceiptPath,
  hasTypedValues,
  isOldDate,
  nextMonth,
  readExpenseMonth,
  sameVendor,
  toFormValues,
  typedAfterReading,
  validateExpense,
} from './expense'

const today = '2026-12-28'
const now = new Date('2026-12-28T04:00:00Z')
const good = { vendor: ' Kedai Contoh ', expense_date: '2026-12-20', total: '45.90', category: 'Groceries', note: '' }
const errorsFor = (changes, confirm = true) => validateExpense({ ...good, ...changes }, { confirm, today }).errors

describe('validateExpense', () => {
  it('accepts a complete expense', () => {
    expect(validateExpense(good, { confirm: true, today })).toEqual({
      errors: {},
      row: { vendor: 'Kedai Contoh', expense_date: '2026-12-20', total: 45.9, category: 'Groceries', note: null },
    })
  })

  it('needs four values to confirm, but none for a draft', () => {
    const empty = toFormValues(null)
    expect(Object.keys(validateExpense(empty, { confirm: true, today }).errors)).toEqual([
      'vendor', 'expense_date', 'total', 'category',
    ])
    const draft = validateExpense(empty, { today })
    expect(draft.errors).toEqual({})
    expect(Object.values(draft.row).every((v) => v === null)).toBe(true)
  })

  it('refuses a future date and one before 2020, also in a draft', () => {
    expect(errorsFor({ expense_date: '2026-12-29' }, false).expense_date).toMatch(/future/)
    expect(errorsFor({ expense_date: '2019-12-31' }, false).expense_date).toMatch(/2020/)
    expect(errorsFor({ expense_date: today })).toEqual({})
    expect(errorsFor({ expense_date: '2020-01-01' })).toEqual({})
  })

  it('refuses a wrong total', () => {
    for (const total of ['0', '-5', '1.234', 'abc', '1e3', '100000000']) {
      expect(errorsFor({ total }, false).total).toBeTruthy()
    }
  })

  it('refuses long text', () => {
    expect(errorsFor({ vendor: 'x'.repeat(121) }).vendor).toBeTruthy()
    expect(errorsFor({ note: 'x'.repeat(301) }).note).toBeTruthy()
    expect(errorsFor({ note: 'x'.repeat(300) })).toEqual({})
  })
})

describe('warnings', () => {
  it('isOldDate starts after 12 months', () => {
    expect(isOldDate('2025-12-28', today)).toBe(false)
    expect(isOldDate('2025-12-27', today)).toBe(true)
    expect(isOldDate('', today)).toBe(false)
  })

  it('sameVendor ignores capitals and spaces', () => {
    expect(sameVendor(' KEDAI  Contoh', 'Kedai contoh')).toBe(true)
    expect(sameVendor('', '')).toBe(false)
    expect(sameVendor('Kedai A', 'Kedai B')).toBe(false)
  })
})

describe('reading and typing', () => {
  const read = { vendor: 'AI shop', expense_date: null, total: 5, category: 'Others' }

  it('keeps everything typed during the first reading', () => {
    expect(typedAfterReading({ vendor: 'Mine', note: 'n' }, {}, read)).toEqual({ vendor: 'Mine', note: 'n' })
  })

  it('"Read again" replaces only what was typed before it, and only if a value was found', () => {
    const before = { vendor: 'Mine', expense_date: '2026-12-01', total: '7', note: 'n' }
    const after = { ...before, total: '8' } // total changed while reading
    expect(typedAfterReading(after, before, read)).toEqual({ expense_date: '2026-12-01', total: '8', note: 'n' })
  })

  it('asks before replacing typed values only', () => {
    const fresh = { read_status: 'done', corrected: false, vendor: 'AI shop' }
    expect(hasTypedValues(fresh, {})).toBe(false)
    expect(hasTypedValues(fresh, { note: 'n' })).toBe(false) // the AI never writes the note
    expect(hasTypedValues(fresh, { total: '7' })).toBe(true)
    expect(hasTypedValues({ ...fresh, corrected: true }, {})).toBe(true)
    expect(hasTypedValues({ read_status: 'failed', vendor: 'Typed' }, {})).toBe(true)
    expect(hasTypedValues({ read_status: 'failed', vendor: null }, {})).toBe(false)
  })
})

describe('months', () => {
  it('goes back to November 2026, or to the oldest expense', () => {
    expect(expenseMonths(null, null, now)).toEqual(['2026-12-01', '2026-11-01'])
    expect(expenseMonths('2026-09-15', null, now).at(-1)).toBe('2026-09-01')
    expect(expenseMonths('2026-12-15', null, now).at(-1)).toBe('2026-11-01')
    expect(expenseMonths(null, '2026-08-01', now).at(-1)).toBe('2026-08-01')
  })

  it('reads the month from the address safely', () => {
    expect(readExpenseMonth('2026-10-01', now)).toBe('2026-10-01')
    for (const bad of [null, 'x', '2027-01-01', '2019-12-01', '2026-13-01', '2026-10-15']) {
      expect(readExpenseMonth(bad, now)).toBe('2026-12-01')
    }
  })

  it('nextMonth crosses the year', () => {
    expect(nextMonth('2026-12-01')).toBe('2027-01-01')
    expect(nextMonth('2026-09-01')).toBe('2026-10-01')
  })
})

describe('other helpers', () => {
  it('confirmedTotal leaves out drafts and stays exact', () => {
    const rows = [
      { status: 'confirmed', total: 0.1 },
      { status: 'confirmed', total: '0.20' },
      { status: 'draft', total: 50 },
      { status: 'draft', total: null },
    ]
    expect(confirmedTotal(rows)).toBe(0.3)
    expect(confirmedTotal([])).toBe(0)
  })

  it('makes a path the database accepts', () => {
    expect(expenseReceiptPath('jpg')).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\/receipt\.jpg$/)
  })

  it('explains refusals', () => {
    expect(expenseError('CL011')).toMatch(/locked/)
    expect(expenseError('toString')).toMatch(/connection/)
    expect(expenseError(undefined, 'Other')).toBe('Other')
  })
})
