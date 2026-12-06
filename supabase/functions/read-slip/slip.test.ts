import { describe, expect, it } from 'vitest'
import { parseSlip, slipMimeType, toBase64 } from './slip'

describe('parseSlip', () => {
  it('keeps clean values', () => {
    const { fields } = parseSlip(
      JSON.stringify({
        amount: 150,
        date: '2026-12-01',
        reference: ' REF123 ',
        bank: 'Test Bank',
        recipient_name: 'Placeholder Home',
        is_transfer_slip: true,
      }),
    )
    expect(fields).toEqual({
      amount: 150,
      date: '2026-12-01',
      reference: 'REF123',
      bank: 'Test Bank',
      recipient_name: 'Placeholder Home',
      is_transfer_slip: true,
    })
  })

  it('drops values the database cannot store', () => {
    const { fields } = parseSlip(
      JSON.stringify({ amount: -5, date: '01/12/2026', reference: '', bank: 42, is_transfer_slip: true }),
    )
    expect(fields.amount).toBeNull()
    expect(fields.date).toBeNull()
    expect(fields.reference).toBeNull()
    expect(fields.bank).toBeNull()
  })

  it('rejects impossible dates and rounds amounts to sen', () => {
    const { fields } = parseSlip(JSON.stringify({ amount: 10.005, date: '2026-02-31', is_transfer_slip: true }))
    expect(fields.date).toBeNull()
    expect(fields.amount).toBe(10.01)
  })

  it('throws on bad JSON or a missing is_transfer_slip', () => {
    expect(() => parseSlip('not json')).toThrow('bad_json')
    expect(() => parseSlip('[]')).toThrow('bad_json')
    expect(() => parseSlip('{"amount": 5}')).toThrow('bad_json')
  })
})

describe('slipMimeType', () => {
  it('prefers an allowed download type, else uses the file ending', () => {
    expect(slipMimeType('pledges/x/receipt.jpg', 'image/png')).toBe('image/png')
    expect(slipMimeType('pledges/x/receipt.pdf', 'application/octet-stream')).toBe('application/pdf')
    expect(slipMimeType('pledges/x/receipt.gif', null)).toBeNull()
  })
})

describe('toBase64', () => {
  it('encodes bytes', () => {
    expect(toBase64(new TextEncoder().encode('hello'))).toBe('aGVsbG8=')
  })
})
