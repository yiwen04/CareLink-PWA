import { describe, it, expect } from 'vitest'
import { heroPaymentError, monthlyReceiptPath } from './heroPayment'

const ID = '3f2b8c1a-0d4e-4f6a-9b7c-1a2b3c4d5e6f'

describe('monthlyReceiptPath', () => {
  // The same rule as in submit_hero_payment()
  const DATABASE_RULE =
    /^subscriptions\/monthly\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$/

  it('fits the database rule for every allowed file type', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']) {
      expect(monthlyReceiptPath(ID, { type })).toMatch(DATABASE_RULE)
    }
    expect(monthlyReceiptPath(ID, { type: 'image/jpeg' })).toBe(`subscriptions/monthly/${ID}.jpg`)
  })
})

describe('heroPaymentError', () => {
  it('reloads the page when its status is out of date', () => {
    expect(heroPaymentError('CL005').reload).toBe(true)
    expect(heroPaymentError('CL006').reload).toBe(true)
    expect(heroPaymentError('CL007')).toEqual({ message: expect.stringContaining('already sent'), reload: true })
  })

  it('keeps the form when another file or another try can work', () => {
    expect(heroPaymentError('CL008').reload).toBe(false)
    for (const code of [undefined, null, '', '500', 'constructor']) {
      expect(heroPaymentError(code)).toEqual({ message: expect.stringContaining('try again'), reload: false })
    }
  })
})
