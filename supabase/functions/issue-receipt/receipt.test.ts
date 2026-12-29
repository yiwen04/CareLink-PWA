import { describe, expect, it } from 'vitest'
import {
  donationHistoryUrl,
  escapeHtml,
  formatReceiptDate,
  formatRM,
  heroPaymentDescription,
  isEligible,
  notEligibleMessage,
  parseInput,
  parseReceiptNo,
  pledgeAmount,
  pledgeDescription,
  receiptPdfPath,
  subscriptionAmount,
  subscriptionDescription,
  toWinAnsi,
  wrapText,
} from './receipt'

const ID = '123e4567-e89b-12d3-a456-426614174000'

describe('parseInput', () => {
  it('accepts a pledge or subscription with a uuid', () => {
    expect(parseInput({ source_type: 'pledge', id: ID })).toEqual({ source_type: 'pledge', id: ID, resend: false })
    expect(parseInput({ source_type: 'subscription', id: ID, resend: true })).toEqual({
      source_type: 'subscription',
      id: ID,
      resend: true,
    })
  })

  it('accepts a monthly Kids Heroes gift', () => {
    expect(parseInput({ source_type: 'hero_payment', id: ID })).toEqual({
      source_type: 'hero_payment',
      id: ID,
      resend: false,
    })
  })

  it('rejects bad input', () => {
    expect(parseInput(null)).toBeNull()
    expect(parseInput('pledge')).toBeNull()
    expect(parseInput({ source_type: 'order', id: ID })).toBeNull()
    expect(parseInput({ source_type: 'pledge', id: 'not-a-uuid' })).toBeNull()
    expect(parseInput({ source_type: 'pledge', id: ID, resend: 'yes' })).toBeNull()
  })
})

describe('parseReceiptNo', () => {
  it('reads year and sequence', () => {
    expect(parseReceiptNo('CL-2026-000123')).toEqual({ year: 2026, seq: 123 })
    expect(parseReceiptNo('CL-2027-1000000')).toEqual({ year: 2027, seq: 1000000 })
  })

  it('rejects anything else', () => {
    expect(parseReceiptNo(null)).toBeNull()
    expect(parseReceiptNo('CL-2026-123')).toBeNull()
    expect(parseReceiptNo('CL-2026-000000')).toBeNull()
    expect(parseReceiptNo('XX-2026-000123')).toBeNull()
  })

  it('builds the storage path', () => {
    expect(receiptPdfPath(2026, 'CL-2026-000123')).toBe('2026/CL-2026-000123.pdf')
  })
})

describe('pledgeAmount', () => {
  it('prefers the slip amount', () => {
    expect(pledgeAmount({ qty: 2, slip_amount: 150, unit_price: 10 })).toBe(150)
  })

  it('falls back to qty x unit price without float errors', () => {
    expect(pledgeAmount({ qty: 3, slip_amount: null, unit_price: 19.9 })).toBe(59.7)
    expect(pledgeAmount({ qty: 5, slip_amount: null, unit_price: '45.50' })).toBe(227.5)
  })

  it('is null when nothing is known', () => {
    expect(pledgeAmount({ qty: 2, slip_amount: null, unit_price: null })).toBeNull()
    expect(pledgeAmount({ qty: 2, slip_amount: 0, unit_price: null })).toBeNull()
  })
})

describe('subscriptionAmount', () => {
  it('returns a positive amount or null', () => {
    expect(subscriptionAmount(30)).toBe(30)
    expect(subscriptionAmount(null)).toBeNull()
  })
})

describe('isEligible', () => {
  it('keeps the rules for pledges and sign-ups', () => {
    expect(isEligible('pledge', 'confirmed', 'money')).toBe(true)
    expect(isEligible('pledge', 'redirected', 'money')).toBe(true)
    expect(isEligible('pledge', 'pending', 'money')).toBe(false)
    expect(isEligible('subscription', 'active')).toBe(true)
    expect(isEligible('subscription', 'failed')).toBe(false)
  })

  it('allows only paid monthly gifts', () => {
    expect(isEligible('hero_payment', 'paid', 'donor')).toBe(true)
    expect(isEligible('hero_payment', 'paid', 'admin')).toBe(true)
    expect(isEligible('hero_payment', 'pending', 'donor')).toBe(false)
    expect(isEligible('hero_payment', 'rejected', 'donor')).toBe(false)
  })

  it('never gives a receipt for donated items', () => {
    for (const status of ['pending', 'confirmed', 'redirected', 'rejected']) {
      expect(isEligible('pledge', status, 'item')).toBe(false)
    }
    expect(isEligible('pledge', 'confirmed', undefined)).toBe(false) // type not loaded: refuse
    expect(notEligibleMessage('pledge', 'confirmed', 'item')).toMatch(/no money was received/)
    expect(notEligibleMessage('pledge', 'pending', 'money')).toMatch(/this pledge is pending/)
  })

  it('never gives the sign-up month a second receipt', () => {
    expect(isEligible('hero_payment', 'paid', 'signup')).toBe(false)
    expect(notEligibleMessage('hero_payment', 'paid')).toMatch(/already has the receipt/)
    expect(notEligibleMessage('hero_payment', 'pending')).toMatch(/this one is pending/)
  })
})

describe('heroPaymentDescription', () => {
  it('names the month', () => {
    expect(heroPaymentDescription('2027-01-01')).toBe('Kids Heroes monthly gift, January 2027')
    expect(heroPaymentDescription('2026-12-01')).toBe('Kids Heroes monthly gift, December 2026')
  })

  it('refuses a month it cannot read', () => {
    for (const bad of ['', '2027-13-01', '2027-00-01', '2027-01-15']) {
      expect(() => heroPaymentDescription(bad)).toThrow('bad_period')
    }
  })
})

describe('descriptions', () => {
  it('describes confirmed and redirected pledges', () => {
    expect(pledgeDescription('confirmed', 5, 'Rice 10kg')).toBe('Pledge: 5 x Rice 10kg')
    expect(pledgeDescription('redirected', 5, 'Rice 10kg')).toBe('General Fund (redirected pledge for Rice 10kg)')
  })

  it('describes subscriptions, with or without a tier', () => {
    expect(subscriptionDescription('Kids Hero RM30')).toBe('Kids Heroes monthly – Kids Hero RM30')
    expect(subscriptionDescription(null)).toBe('Kids Heroes monthly')
  })

  it('keeps descriptions within 300 characters', () => {
    expect(pledgeDescription('confirmed', 1, 'x'.repeat(400))).toHaveLength(300)
  })
})

describe('formatRM', () => {
  it('formats ringgit with commas and two decimals', () => {
    expect(formatRM(1234)).toBe('RM 1,234.00')
    expect(formatRM(59.7)).toBe('RM 59.70')
    expect(formatRM(1234567.5)).toBe('RM 1,234,567.50')
    expect(formatRM(0.05)).toBe('RM 0.05')
  })
})

describe('formatReceiptDate', () => {
  it('uses Malaysian time', () => {
    // 17:00 UTC on 5 Dec is already 1 am on 6 Dec in Kuala Lumpur
    expect(formatReceiptDate('2026-12-05T17:00:00Z')).toBe('6 Dec 2026')
    expect(formatReceiptDate('2026-09-01T03:00:00Z')).toBe('1 Sep 2026')
  })
})

describe('toWinAnsi', () => {
  it('keeps Latin text and common punctuation', () => {
    expect(toWinAnsi('José – “Café” €5')).toBe('José – “Café” €5')
  })

  it('replaces characters the PDF font cannot draw', () => {
    expect(toWinAnsi('Tan 陈 Ali')).toBe('Tan ? Ali')
    expect(toWinAnsi('Hi 😊')).toBe('Hi ?')
    expect(toWinAnsi('a\nb')).toBe('a b')
  })
})

describe('wrapText', () => {
  const measure = (s: string) => s.length // 1 unit per character

  it('wraps at word boundaries', () => {
    expect(wrapText('one two three four', 9, measure)).toEqual(['one two', 'three', 'four'])
  })

  it('cuts a word that is longer than the line', () => {
    expect(wrapText('abcdefghij', 4, measure)).toEqual(['abcd', 'efgh', 'ij'])
  })

  it('returns one empty line for empty text', () => {
    expect(wrapText('', 10, measure)).toEqual([''])
  })
})

describe('escapeHtml', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<b>"Tom" & 'Jerry'</b>`)).toBe('&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;')
  })
})

describe('donationHistoryUrl', () => {
  it('links to /my-donations with no email in the URL', () => {
    const url = donationHistoryUrl('https://carelink.example')
    expect(url).toBe('https://carelink.example/my-donations')
    expect(url).not.toMatch(/email|@|\?/)
  })

  it('drops trailing slashes and spaces', () => {
    expect(donationHistoryUrl(' https://carelink.example/ ')).toBe('https://carelink.example/my-donations')
  })

  it('falls back to the Vercel site when the secret is missing or empty', () => {
    expect(donationHistoryUrl(undefined)).toBe('https://carelink-pwa.vercel.app/my-donations')
    expect(donationHistoryUrl('')).toBe('https://carelink-pwa.vercel.app/my-donations')
    expect(donationHistoryUrl('  /  ')).toBe('https://carelink-pwa.vercel.app/my-donations')
  })
})
