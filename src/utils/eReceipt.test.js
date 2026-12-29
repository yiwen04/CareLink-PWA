import { describe, expect, it } from 'vitest'
import {
  actionResultMessage,
  approvalMessage,
  canHaveReceipt,
  giftReceiptNote,
  receiptErrorMessage,
  sentTimesText,
} from './eReceipt'

describe('canHaveReceipt', () => {
  it('allows confirmed and redirected pledges, and active subscriptions', () => {
    expect(canHaveReceipt('pledge', 'confirmed')).toBe(true)
    expect(canHaveReceipt('pledge', 'redirected')).toBe(true)
    expect(canHaveReceipt('subscription', 'active')).toBe(true)
  })

  it('never allows one for donated items', () => {
    expect(canHaveReceipt('pledge', 'confirmed', 'item')).toBe(false)
    expect(canHaveReceipt('pledge', 'confirmed', 'money')).toBe(true)
  })

  it('allows only paid monthly gifts', () => {
    expect(canHaveReceipt('hero_payment', 'paid')).toBe(true)
    expect(canHaveReceipt('hero_payment', 'pending')).toBe(false)
    expect(canHaveReceipt('hero_payment', 'rejected')).toBe(false)
  })

  it('hides it for pending, rejected and failed donations', () => {
    expect(canHaveReceipt('pledge', 'pending')).toBe(false)
    expect(canHaveReceipt('pledge', 'rejected')).toBe(false)
    expect(canHaveReceipt('subscription', 'pending')).toBe(false)
    expect(canHaveReceipt('subscription', 'failed')).toBe(false)
    expect(canHaveReceipt('subscription', 'confirmed')).toBe(false)
    expect(canHaveReceipt('other', 'active')).toBe(false)
  })
})

describe('receiptErrorMessage', () => {
  it('explains network, login and admin problems', () => {
    expect(receiptErrorMessage(null)).toMatch(/connection/)
    expect(receiptErrorMessage(401)).toMatch(/Log in again/)
    expect(receiptErrorMessage(403)).toMatch(/Only admins/)
  })

  it('tells "in progress" apart from "not eligible" on 409', () => {
    expect(receiptErrorMessage(409, 'receipt_in_progress')).toMatch(/being created/)
    expect(receiptErrorMessage(409, 'not_eligible')).toMatch(/not confirmed/)
  })

  it('asks for the slip amount on 422', () => {
    expect(receiptErrorMessage(422, 'amount_unknown')).toBe(
      'Amount unknown – set the slip amount, then press Issue receipt.'
    )
  })

  it('falls back to a general message', () => {
    expect(receiptErrorMessage(500, 'pdf_upload_failed')).toMatch(/Something went wrong/)
  })
})

describe('approvalMessage', () => {
  it('says the receipt was emailed', () => {
    expect(approvalMessage({ data: { receipt_no: 'CL-2026-0001', email_status: 'sent' } })).toBe(
      'Approved. Receipt CL-2026-0001 emailed to the donor.'
    )
  })

  it('says the email failed', () => {
    expect(approvalMessage({ data: { receipt_no: 'CL-2026-0002', email_status: 'failed' } })).toBe(
      'Approved. Receipt CL-2026-0002 created but the email failed – use Resend.'
    )
  })

  it('explains an unknown amount (422)', () => {
    expect(approvalMessage({ error: 'x', status: 422 })).toBe(
      'Approved. Receipt not issued: amount unknown – set the slip amount, then press Issue receipt.'
    )
  })

  it('gives a retry hint for any other error', () => {
    const text = 'Approved. Receipt not issued – press Issue receipt to try again.'
    expect(approvalMessage({ error: 'x', status: 500 })).toBe(text)
    expect(approvalMessage({ error: 'x', status: null })).toBe(text)
    expect(approvalMessage(undefined)).toBe(text)
  })
})

describe('giftReceiptNote', () => {
  it('says what happened to the e-receipt', () => {
    expect(giftReceiptNote({ data: { receipt_no: 'CL-2027-000001', email_status: 'sent' } })).toBe(
      'Receipt CL-2027-000001 emailed to the donor.'
    )
    expect(giftReceiptNote({ data: { receipt_no: 'CL-2027-000001', email_status: 'failed' } })).toMatch(/press Resend/)
  })

  it('says how to try again when there is no receipt', () => {
    expect(giftReceiptNote({ error: 'x', status: 500 })).toMatch(/press Issue receipt/)
    expect(giftReceiptNote(undefined)).toMatch(/press Issue receipt/)
  })
})

describe('actionResultMessage', () => {
  it('reports sent and failed emails', () => {
    expect(actionResultMessage({ receipt_no: 'CL-2026-0003', email_status: 'sent' })).toMatch(/emailed/)
    expect(actionResultMessage({ receipt_no: 'CL-2026-0003', email_status: 'failed' })).toMatch(/email failed/)
  })
})

describe('sentTimesText', () => {
  it('counts with the right word', () => {
    expect(sentTimesText(0)).toBe('Not emailed yet')
    expect(sentTimesText(null)).toBe('Not emailed yet')
    expect(sentTimesText(1)).toBe('Sent 1 time')
    expect(sentTimesText(3)).toBe('Sent 3 times')
  })
})
