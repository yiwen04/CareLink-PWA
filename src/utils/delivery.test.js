import { describe, expect, it } from 'vitest'
import { textToValue } from './dateText'
import {
  deliveryLabel,
  isItemPledge,
  isPastExpected,
  lastExpectedDate,
  readDeliveryError,
  validateDelivery,
  whatsAppLink,
} from './delivery'

const TODAY = '2026-12-29'

describe('lastExpectedDate', () => {
  it('is 60 days ahead, across months and years', () => {
    expect(lastExpectedDate(TODAY)).toBe('2027-02-27')
    expect(lastExpectedDate('2028-01-01')).toBe('2028-03-01') // leap year
  })
})

describe('validateDelivery', () => {
  const check = (date, method = 'courier') => validateDelivery({ method, date }, TODAY)

  it('accepts today, the last day and both methods', () => {
    expect(check(TODAY)).toEqual({})
    expect(check('2027-02-27')).toEqual({})
    expect(check('2027-01-05', 'drop_off')).toEqual({})
  })

  it('refuses a past date and more than 60 days ahead', () => {
    expect(check('2026-12-28').date).toBe('Choose a date from today to 27/02/2027.')
    expect(check('2027-02-28').date).toBe('Choose a date from today to 27/02/2027.')
  })

  it('needs a date, and never takes an unfinished or impossible one for empty', () => {
    expect(check('').date).toBe('Please enter the expected date.')
    for (const typed of ['31/02/2027', '05/1', '05/01/27']) {
      expect(check(textToValue(typed)).date).toBe('Please choose a valid date.')
    }
  })

  it('needs a delivery method', () => {
    expect(check(TODAY, '').method).toBe('Please choose how you will send it.')
    expect(check(TODAY, 'pigeon').method).toBeTruthy()
  })
})

describe('readDeliveryError', () => {
  it('explains the two database refusals and nothing else', () => {
    expect(readDeliveryError({ code: 'CL013' }).reason).toBe('not_accepted')
    expect(readDeliveryError({ code: 'CL014' }, TODAY)).toEqual({
      reason: 'date',
      message: 'Choose a date from today to 27/02/2027.',
    })
    expect(readDeliveryError({ code: 'CL001' })).toBeNull()
    expect(readDeliveryError(null)).toBeNull()
  })
})

describe('isPastExpected', () => {
  const offer = { pledge_type: 'item', status: 'pending', expected_date: '2026-12-28' }

  it('is late from the day after the expected date', () => {
    expect(isPastExpected(offer, TODAY)).toBe(true)
    expect(isPastExpected({ ...offer, expected_date: TODAY }, TODAY)).toBe(false)
  })

  it('is only for waiting item offers', () => {
    expect(isPastExpected({ ...offer, status: 'confirmed' }, TODAY)).toBe(false)
    expect(isPastExpected({ pledge_type: 'money', status: 'pending', expected_date: null }, TODAY)).toBe(false)
  })
})

describe('labels', () => {
  it('names the method and the type', () => {
    expect(deliveryLabel('drop_off')).toBe('Drop-off')
    expect(deliveryLabel('courier')).toBe('Courier')
    expect(isItemPledge({ pledge_type: 'item' })).toBe(true)
    expect(isItemPledge({ pledge_type: 'money' })).toBe(false)
    expect(isItemPledge({})).toBe(false)
  })
})

describe('whatsAppLink', () => {
  it('goes to En. Yahya with the item, quantity and reference filled in', () => {
    const url = new URL(whatsAppLink({ itemName: 'Rice & oil (10kg)', qty: 2, reference: 'AB12CD34' }))
    expect(url.origin + url.pathname).toBe('https://wa.me/60139999524')
    const text = url.searchParams.get('text')
    expect(text).toContain('2 × Rice & oil (10kg)')
    expect(text).toContain('AB12CD34')
    expect(text).not.toMatch(/@|\d{3}-\d{3}/) // no email or phone number
  })
})
