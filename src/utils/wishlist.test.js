import { describe, expect, it } from 'vitest'
import { describeItem, mostNeeded } from './wishlist'

const item = (over) => ({ id: 'x', target_qty: 10, pledged_qty: 0, urgency: 'medium', ...over })
const totals = (qty_confirmed, qty_pending, qty_remaining) => ({ qty_confirmed, qty_pending, qty_remaining })

describe('describeItem', () => {
  it('counts pending pledges in the numbers', () => {
    const view = describeItem(item({ pledged_qty: 4, availability: totals(4, 2, 4) }))
    expect(view).toMatchObject({ isClosed: false, percent: 60, pledgedText: '6 / 10 pledged', leftText: '4 left' })
    expect(view.badge.label).toBe('Needed')
  })

  it('falls back to the confirmed count when the totals are missing', () => {
    expect(describeItem(item({ pledged_qty: 3 }))).toMatchObject({ pledgedText: '3 / 10 pledged', leftText: '7 left' })
  })

  it('marks an item covered by pending pledges as fully pledged', () => {
    const view = describeItem(item({ pledged_qty: 6, availability: totals(6, 4, 0) }))
    expect(view).toMatchObject({ isClosed: true, isFullyPledged: true, leftText: null })
    expect(view.badge.label).toBe('Fully pledged')
  })

  it('marks a confirmed item as completed', () => {
    const view = describeItem(item({ pledged_qty: 10, availability: totals(10, 0, 0) }))
    expect(view).toMatchObject({ isClosed: true, isFullyPledged: false })
    expect(view.badge.label).toBe('Completed')
  })
})

describe('mostNeeded', () => {
  it('leaves out completed and fully pledged items, keeps the order, stops at 3', () => {
    const items = [
      item({ id: 'a' }),
      item({ id: 'done', pledged_qty: 10 }),
      item({ id: 'b' }),
      item({ id: 'full', availability: totals(0, 10, 0) }),
      item({ id: 'c' }),
      item({ id: 'd' }),
    ]
    expect(mostNeeded(items).map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })

  it('is empty when nothing is needed', () => {
    expect(mostNeeded([item({ pledged_qty: 10 })])).toEqual([])
  })
})
