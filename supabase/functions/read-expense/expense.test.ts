import { describe, expect, it } from 'vitest'
import { foundFields, parseExpense, parseInput, todayInKL } from './expense'

const TODAY = '2026-12-28'
const good = { vendor: 'Kedai Contoh', date: '2026-12-20', total: 45.9, category: 'Groceries', is_receipt: true }
const read = (changes: object) => parseExpense(JSON.stringify({ ...good, ...changes }), TODAY).fields

describe('parseExpense', () => {
  it('keeps clean values', () => {
    const { fields, isReceipt, raw } = parseExpense(JSON.stringify(good), TODAY)
    expect(isReceipt).toBe(true)
    expect(raw).toEqual(good)
    expect(fields).toEqual({ vendor: 'Kedai Contoh', expense_date: '2026-12-20', total: 45.9, category: 'Groceries' })
  })

  it('leaves out a missing or impossible total, and keeps the rest', () => {
    for (const total of [null, undefined, 0, -5, 0.001, 100_000_000, '45.90']) expect(read({ total }).total).toBeNull()
    expect(read({ total: null }).vendor).toBe('Kedai Contoh')
    expect(read({ total: 10.005 }).total).toBe(10.01)
  })

  it('leaves out a future date, but accepts today', () => {
    expect(read({ date: '2026-12-29' }).expense_date).toBeNull()
    expect(read({ date: TODAY }).expense_date).toBe(TODAY)
  })

  it('leaves out a date before 2020 or one that does not exist', () => {
    expect(read({ date: '2019-12-31' }).expense_date).toBeNull()
    expect(read({ date: '2020-01-01' }).expense_date).toBe('2020-01-01')
    expect(read({ date: '2026-02-31' }).expense_date).toBeNull()
    expect(read({ date: '20/12/2026' }).expense_date).toBeNull()
  })

  it('leaves out an unknown category', () => {
    expect(read({ category: 'Food' }).category).toBeNull()
    expect(read({ category: 'Therapy & Medical' }).category).toBe('Therapy & Medical')
  })

  it('tidies and shortens the vendor', () => {
    expect(read({ vendor: '  Kedai \n Contoh ' }).vendor).toBe('Kedai Contoh')
    expect(read({ vendor: 'x'.repeat(300) }).vendor).toHaveLength(120)
    expect(read({ vendor: '  ' }).vendor).toBeNull()
  })

  it('says when it is not a receipt', () => {
    expect(parseExpense(JSON.stringify({ ...good, is_receipt: false }), TODAY).isReceipt).toBe(false)
  })

  it('refuses an unreadable answer', () => {
    for (const text of ['oops', 'null', '[]', '{}', '{"is_receipt":"yes"}']) {
      expect(() => parseExpense(text, TODAY)).toThrow('bad_json')
    }
  })
})

describe('small helpers', () => {
  it('foundFields drops empty values', () => {
    expect(foundFields({ vendor: 'A', expense_date: null, total: 5, category: null })).toEqual({ vendor: 'A', total: 5 })
  })

  it('todayInKL changes day at midnight in Malaysia', () => {
    expect(todayInKL(new Date('2026-12-27T15:59:59Z'))).toBe('2026-12-27')
    expect(todayInKL(new Date('2026-12-27T16:00:00Z'))).toBe('2026-12-28')
  })

  it('parseInput accepts only a uuid', () => {
    expect(parseInput({ id: '11111111-2222-4333-8444-555555555555' })).toBeTruthy()
    for (const body of [null, {}, { id: 5 }, { id: '1; drop table' }]) expect(parseInput(body)).toBeNull()
  })
})
