import { describe, expect, it } from 'vitest'
import { dateToText, isWrongDate, textToDate, textToValue, tidyDateText } from './dateText'
import { validateExpense } from './expense'
import { validateSlipEdit } from './slip'

// Type one character after another at the end of the box
const type = (keys) => [...keys].reduce((text, key) => tidyDateText(text + key), '')

describe('textToDate', () => {
  it('reads day first, with or without leading zeros', () => {
    expect(textToDate('05/12/2026')).toBe('2026-12-05')
    expect(textToDate('5/12/2026')).toBe('2026-12-05')
    expect(textToDate('5/1/2026')).toBe('2026-01-05')
    expect(textToDate('31/12/2026')).toBe('2026-12-31')
  })

  it('knows leap years', () => {
    expect(textToDate('29/02/2024')).toBe('2024-02-29')
    expect(textToDate('29/02/2000')).toBe('2000-02-29')
    expect(textToDate('29/02/2026')).toBeNull()
    expect(textToDate('29/02/2100')).toBeNull()
  })

  it('refuses impossible dates instead of moving to another day', () => {
    for (const text of ['31/02/2026', '30/02/2024', '31/04/2026', '12/25/2026', '00/12/2026', '05/00/2026', '32/01/2026']) {
      expect(textToDate(text)).toBeNull()
    }
  })

  it('refuses unfinished text', () => {
    for (const text of ['', '05', '05/12', '05/12/', '05/12/26', '05/12/202', '05/12/20261', '05/12/0206', '5 Dec 2026']) {
      expect(textToDate(text)).toBeNull()
    }
  })
})

describe('dateToText', () => {
  it('shows DD/MM/YYYY and leaves other text alone', () => {
    expect(dateToText('2026-12-05')).toBe('05/12/2026')
    expect(dateToText('')).toBe('')
    expect(dateToText('31/02/2026')).toBe('31/02/2026')
  })

  it('goes there and back for every day of a leap year and a normal year', () => {
    for (let time = Date.UTC(2024, 0, 1); time < Date.UTC(2026, 0, 1); time += 86_400_000) {
      const date = new Date(time).toISOString().slice(0, 10)
      expect(textToDate(dateToText(date))).toBe(date)
    }
  })
})

describe('tidyDateText', () => {
  it('adds the slashes while typing', () => {
    expect(type('05')).toBe('05')
    expect(type('051')).toBe('05/1')
    expect(type('05122026')).toBe('05/12/2026')
    expect(type('05/12/2026')).toBe('05/12/2026')
    expect(type('5/12/2026')).toBe('5/12/2026')
    expect(type('5/1/2026')).toBe('5/1/2026')
  })

  it('lets a slash be deleted', () => {
    expect(tidyDateText('05')).toBe('05')
    expect(tidyDateText('05/12')).toBe('05/12')
  })

  it('accepts pasted dates', () => {
    expect(tidyDateText(' 05-12-2026 ')).toBe('05/12/2026')
    expect(tidyDateText('5.12.2026')).toBe('5/12/2026')
    expect(tidyDateText('2026-12-05')).toBe('05/12/2026')
  })

  it('adds nothing when typing in the middle', () => {
    expect(tidyDateText('0512/2026', false)).toBe('0512/2026')
  })
})

describe('isWrongDate', () => {
  it('is true for unfinished and impossible dates only', () => {
    expect(isWrongDate('')).toBe(false)
    expect(isWrongDate('2024-02-29')).toBe(false)
    expect(isWrongDate('2026-02-31')).toBe(true)
    expect(isWrongDate('31/02/2026')).toBe(true)
    expect(isWrongDate('05/1')).toBe(true)
  })
})

describe('the forms refuse a wrong date', () => {
  const wrong = ['31/02/2026', '29/02/2026', '05/1', '05/12/26', '2026-02-31', 'abc']

  it('never lets it be saved as empty or as another date', () => {
    for (const text of wrong) {
      const value = textToValue(tidyDateText(text))
      const expense = { vendor: 'Kedai Contoh', expense_date: value, total: '5', category: 'Others', note: '' }
      expect(validateExpense(expense).errors.expense_date).toBe('Please choose a valid date.')
      expect(validateSlipEdit({ amount: '5', date: value }).errors.date).toBe('Please choose a valid date.')
    }
  })

  it('saves a good one as YYYY-MM-DD', () => {
    const date = textToValue(tidyDateText('5/12/2026'))
    expect(validateSlipEdit({ amount: '5', date }, '2026-12-29')).toMatchObject({ errors: {}, row: { slip_date: '2026-12-05' } })
  })
})
