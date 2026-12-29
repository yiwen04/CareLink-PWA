import { describe, expect, it } from 'vitest'
import { mergeRecent, receiptChipKind, receiptOf, recentDate, recentLink, recentStatusLabel } from './recentDonations'

describe('receiptOf', () => {
  it('accepts an object, an array or nothing', () => {
    expect(receiptOf({ donation_receipts: { receipt_no: 'A' } })).toEqual({ receipt_no: 'A' })
    expect(receiptOf({ donation_receipts: [{ receipt_no: 'B' }] })).toEqual({ receipt_no: 'B' })
    expect(receiptOf({ donation_receipts: [] })).toBeNull()
    expect(receiptOf({ donation_receipts: null })).toBeNull()
    expect(receiptOf({})).toBeNull()
  })
})

describe('receiptChipKind', () => {
  it('maps the email status', () => {
    expect(receiptChipKind(null)).toBe('none')
    expect(receiptChipKind({ email_status: 'sent' })).toBe('sent')
    expect(receiptChipKind({ email_status: 'failed' })).toBe('failed')
    expect(receiptChipKind({ email_status: 'pending' })).toBe('pending')
  })
})

describe('recentDate', () => {
  it('uses started_at for heroes, falling back to created_at', () => {
    expect(recentDate({ kind: 'hero', started_at: '2026-12-05', created_at: '2026-12-01' })).toBe('2026-12-05')
    expect(recentDate({ kind: 'hero', started_at: null, created_at: '2026-12-01' })).toBe('2026-12-01')
    expect(recentDate({ kind: 'pledge', created_at: '2026-12-02' })).toBe('2026-12-02')
  })
})

describe('mergeRecent', () => {
  const pledges = [
    { id: '1', created_at: '2026-12-01T00:00:00Z' },
    { id: '2', created_at: '2026-12-04T00:00:00Z' },
  ]
  const heroes = [{ id: '1', created_at: '2026-11-01T00:00:00Z', started_at: '2026-12-03T00:00:00Z' }]

  it('sorts newest first and keeps keys unique across tables', () => {
    const rows = mergeRecent(pledges, heroes)
    expect(rows.map((r) => r.key)).toEqual(['pledge-2', 'hero-1', 'pledge-1'])
    expect(rows.map((r) => r.kind)).toEqual(['pledge', 'hero', 'pledge'])
  })

  it('cuts the list at the limit', () => {
    expect(mergeRecent(pledges, heroes, 2)).toHaveLength(2)
  })

  it('copes with missing lists', () => {
    expect(mergeRecent(null, undefined)).toEqual([])
  })
})

describe('recentStatusLabel', () => {
  it('shows friendly words, and an unknown status as it is', () => {
    expect(recentStatusLabel({ status: 'redirected' })).toBe('General Fund')
    expect(recentStatusLabel({ status: 'active' })).toBe('Active')
    expect(recentStatusLabel({ status: 'new-status' })).toBe('new-status')
  })

  it('says Received for items, Confirmed for money', () => {
    expect(recentStatusLabel({ status: 'confirmed', pledge_type: 'item' })).toBe('Received')
    expect(recentStatusLabel({ status: 'confirmed', pledge_type: 'money' })).toBe('Confirmed')
  })
})

describe('recentLink', () => {
  it('opens the right detail page and returns to the Recent tab', () => {
    const state = { back: '/admin/donations?tab=recent' }
    expect(recentLink({ kind: 'pledge', id: '1' })).toEqual({ to: '/admin/donations/1', state })
    expect(recentLink({ kind: 'hero', id: '2' })).toEqual({ to: '/admin/heroes/2', state })
  })
})
