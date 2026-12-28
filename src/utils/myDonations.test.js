import { describe, expect, it } from 'vitest'
import { bestHeroBadges, donationTitle, receiptState, splitDonations, statusChip } from './myDonations'

describe('statusChip', () => {
  it('labels pledge statuses', () => {
    expect(statusChip('pledge', 'pending').label).toBe('Waiting for verification')
    expect(statusChip('pledge', 'confirmed').label).toBe('Confirmed')
    expect(statusChip('pledge', 'rejected').label).toBe('Not received')
    expect(statusChip('pledge', 'redirected').label).toBe('Moved to General Fund')
  })

  it('labels subscription statuses', () => {
    expect(statusChip('subscription', 'pending').label).toBe('Waiting for verification')
    expect(statusChip('subscription', 'active')).toEqual({ label: 'Active', tone: 'good' })
    expect(statusChip('subscription', 'failed')).toEqual({ label: 'Not received', tone: 'bad' })
  })

  it('labels monthly gift statuses', () => {
    expect(statusChip('hero_payment', 'pending').label).toBe('Waiting for verification')
    expect(statusChip('hero_payment', 'paid')).toEqual({ label: 'Paid', tone: 'good' })
    expect(statusChip('hero_payment', 'rejected')).toEqual({ label: 'Not matched', tone: 'bad' })
  })

  it('falls back to pending for anything unknown', () => {
    expect(statusChip('pledge', 'weird').tone).toBe('pending')
    expect(statusChip('other', 'active').tone).toBe('pending')
  })
})

describe('donationTitle', () => {
  it('shows qty × item for pledges and the tier for Kids Heroes', () => {
    expect(donationTitle({ kind: 'pledge', qty: 2, title: 'Rice 10kg' })).toBe('2 × Rice 10kg')
    expect(donationTitle({ kind: 'subscription', qty: null, title: 'Gold tier' })).toBe('Gold tier')
    expect(donationTitle({ kind: 'hero_payment', qty: null, title: 'Kids Heroes – January 2027' })).toBe(
      'Kids Heroes – January 2027'
    )
  })
})

describe('receiptState', () => {
  it('offers a download when there is a PDF', () => {
    expect(receiptState({ status: 'confirmed', receipt_pdf_path: '2026/CL-2026-000001.pdf' })).toBe('download')
    expect(receiptState({ status: 'redirected', receipt_pdf_path: '2026/x.pdf' })).toBe('download')
  })

  it('says "coming soon" for confirmed / active / paid without a PDF', () => {
    expect(receiptState({ status: 'confirmed', receipt_pdf_path: null })).toBe('soon')
    expect(receiptState({ status: 'active', receipt_pdf_path: null })).toBe('soon')
    expect(receiptState({ status: 'paid', receipt_pdf_path: null })).toBe('soon')
  })

  it('shows nothing otherwise', () => {
    expect(receiptState({ status: 'pending', receipt_pdf_path: null })).toBe('none')
    expect(receiptState({ status: 'rejected', receipt_pdf_path: null })).toBe('none')
    expect(receiptState({ status: 'redirected', receipt_pdf_path: null })).toBe('none')
  })
})

describe('splitDonations', () => {
  it('splits by kind and keeps the order', () => {
    const rows = [
      { kind: 'pledge', id: 'p2' },
      { kind: 'subscription', id: 's1' },
      { kind: 'pledge', id: 'p1' },
    ]
    const { pledges, heroes } = splitDonations(rows)
    expect(pledges.map((r) => r.id)).toEqual(['p2', 'p1'])
    expect(heroes.map((r) => r.id)).toEqual(['s1'])
  })

  it('keeps monthly gifts out of the subscriptions', () => {
    const { pledges, heroes, heroGifts } = splitDonations([
      { kind: 'hero_payment', id: 'h1' },
      { kind: 'pledge', id: 'p1' },
      { kind: 'subscription', id: 's1' },
      { kind: 'something new', id: 'x' },
    ])
    expect(pledges.map((r) => r.id)).toEqual(['p1'])
    expect(heroes.map((r) => r.id)).toEqual(['s1'])
    expect(heroGifts.map((r) => r.id)).toEqual(['h1', 's1'])
  })

  it('copes with no rows', () => {
    expect(splitDonations(null)).toEqual({ pledges: [], heroes: [], heroGifts: [] })
  })
})

describe('bestHeroBadges', () => {
  const now = new Date('2026-12-07T00:00:00Z')

  it('is empty without an active subscription', () => {
    expect(bestHeroBadges([], now)).toEqual([])
    expect(
      bestHeroBadges(
        [
          { kind: 'subscription', status: 'pending', started_at: null },
          { kind: 'subscription', status: 'failed', started_at: null },
          { kind: 'pledge', status: 'confirmed' },
        ],
        now
      )
    ).toEqual([])
  })

  it('gives Kids Hero for a new active subscription', () => {
    expect(bestHeroBadges([{ kind: 'subscription', status: 'active', started_at: '2026-12-01T00:00:00Z' }], now)).toEqual([
      'kids-hero',
    ])
  })

  it('skips an inactive subscription', () => {
    const old = { kind: 'subscription', status: 'active', started_at: '2026-02-01T00:00:00Z', is_inactive: true }
    expect(bestHeroBadges([old], now)).toEqual([])
    expect(
      bestHeroBadges([old, { kind: 'subscription', status: 'active', started_at: '2026-12-01T00:00:00Z' }], now)
    ).toEqual(['kids-hero'])
  })

  it('picks the subscription with the highest badge', () => {
    const rows = [
      { kind: 'subscription', status: 'active', started_at: '2026-11-01T00:00:00Z' }, // 1 month
      { kind: 'subscription', status: 'active', started_at: '2026-02-01T00:00:00Z' }, // 10 months → silver
      { kind: 'subscription', status: 'active', started_at: '2026-08-01T00:00:00Z' }, // 4 months → bronze
    ]
    expect(bestHeroBadges(rows, now)).toEqual(['kids-hero', 'silver'])
  })
})
