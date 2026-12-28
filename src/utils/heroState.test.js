import { describe, it, expect } from 'vitest'
import { heroState } from './heroState'

const now = new Date('2026-12-28T00:00:00Z')
const sub = (id, status, started_at = null, amount = 30) => ({ id, status, started_at, amount })
const ex = (id, started_at) => ({ ...sub(id, 'active', started_at), is_inactive: true })
const NONE = { state: 'none', hero: null, monthlyAmount: 0, earned: [] }

describe('heroState', () => {
  it('none: no subscriptions, or nothing loaded', () => {
    expect(heroState([], now)).toEqual(NONE)
    expect(heroState(null, now)).toEqual(NONE)
  })

  it('a failed subscription counts as none', () => {
    expect(heroState([sub('a', 'failed')], now)).toEqual(NONE)
  })

  it('pending: shows the newest pending one, also next to a failed one', () => {
    const result = heroState([sub('a', 'failed'), sub('b', 'pending'), sub('c', 'pending')], now)
    expect(result).toMatchObject({ state: 'pending', hero: { id: 'b' }, monthlyAmount: 0, earned: [] })
  })

  it('active: amount and every badge earned so far', () => {
    const result = heroState([sub('a', 'active', '2026-02-01T00:00:00Z', 50)], now)
    expect(result).toMatchObject({
      state: 'active',
      hero: { id: 'a' },
      monthlyAmount: 50,
      earned: ['kids-hero', 'bronze', 'silver'],
    })
  })

  it('active beats pending, and the pending amount is not counted', () => {
    const result = heroState([sub('new', 'pending', null, 99), sub('old', 'active', '2026-12-01T00:00:00Z')], now)
    expect(result).toMatchObject({ state: 'active', hero: { id: 'old' }, monthlyAmount: 30, earned: ['kids-hero'] })
  })

  it('two active: the highest badge, and the total amount (also when sent as text)', () => {
    const result = heroState(
      [sub('new', 'active', '2026-11-01T00:00:00Z', '12.10'), sub('old', 'active', '2026-08-01T00:00:00Z', '12.20')],
      now
    )
    expect(result).toMatchObject({ hero: { id: 'old' }, monthlyAmount: 24.3, earned: ['kids-hero', 'bronze'] })
  })

  it('inactive: links to the hero page, with no amount and no badges', () => {
    const result = heroState(
      [sub('x', 'failed'), ex('new', '2026-08-01T00:00:00Z'), ex('old', '2026-02-01T00:00:00Z')],
      now
    )
    expect(result).toMatchObject({ state: 'inactive', hero: { id: 'old' }, monthlyAmount: 0, earned: [] })
  })

  it('active and pending beat inactive, and inactive amounts are not counted', () => {
    const old = ex('old', '2026-02-01T00:00:00Z')
    expect(heroState([old, sub('a', 'active', '2026-12-01T00:00:00Z', 50)], now)).toMatchObject({
      state: 'active',
      hero: { id: 'a' },
      monthlyAmount: 50,
      earned: ['kids-hero'],
    })
    expect(heroState([old, sub('p', 'pending')], now)).toMatchObject({ state: 'pending', hero: { id: 'p' } })
  })

  it('active without a start date still works', () => {
    expect(heroState([sub('a', 'active')], now)).toMatchObject({ state: 'active', hero: { id: 'a' }, earned: ['kids-hero'] })
  })
})
