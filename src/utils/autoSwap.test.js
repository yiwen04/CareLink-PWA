import { describe, expect, it } from 'vitest'
import { resolveCurrent, shouldSwap, stepId, swipeStep } from './autoSwap'

const ids = ['a', 'b', 'c']

describe('stepId (next / previous)', () => {
  it('goes to the next item and back to the first after the last', () => {
    expect(stepId(ids, 'a', 1)).toBe('b')
    expect(stepId(ids, 'c', 1)).toBe('a')
  })

  it('goes to the previous item and round to the last', () => {
    expect(stepId(ids, 'b', -1)).toBe('a')
    expect(stepId(ids, 'a', -1)).toBe('c')
  })

  it('stays on the same item when there is only one, and copes with none', () => {
    expect(stepId(['a'], 'a', 1)).toBe('a')
    expect(stepId([], 'a', 1)).toBeNull()
  })
})

describe('shouldSwap (pause)', () => {
  const on = { count: 3, paused: false, held: false, hidden: false }

  it('runs when nothing holds it', () => {
    expect(shouldSwap(on)).toBe(true)
  })

  it.each(['paused', 'held', 'hidden'])('stops while %s', (reason) => {
    expect(shouldSwap({ ...on, [reason]: true })).toBe(false)
  })

  it('never runs with one item or none', () => {
    expect(shouldSwap({ ...on, count: 1 })).toBe(false)
    expect(shouldSwap({ ...on, count: 0 })).toBe(false)
  })
})

describe('resolveCurrent (live updates)', () => {
  it('starts on the first item', () => {
    expect(resolveCurrent(ids, { id: null, index: 0 })).toEqual({ id: 'a', index: 0 })
  })

  it('stays on the same item when the order changes', () => {
    expect(resolveCurrent(['c', 'b', 'a'], { id: 'a', index: 0 })).toEqual({ id: 'a', index: 2 })
  })

  it('shows the item that took its place when the shown item is removed', () => {
    expect(resolveCurrent(['a', 'c', 'd'], { id: 'b', index: 1 })).toEqual({ id: 'c', index: 1 })
  })

  it('shows the last item when the removed one was last', () => {
    expect(resolveCurrent(['a', 'b'], { id: 'c', index: 2 })).toEqual({ id: 'b', index: 1 })
  })

  it('has nothing to show when the list is empty', () => {
    expect(resolveCurrent([], { id: 'a', index: 0 })).toEqual({ id: null, index: 0 })
  })
})

describe('swipeStep', () => {
  it('swiping left shows the next item, right the previous', () => {
    expect(swipeStep(-80, 5)).toBe(1)
    expect(swipeStep(80, -5)).toBe(-1)
  })

  it('ignores taps and scrolling the page', () => {
    expect(swipeStep(-10, 0)).toBe(0)
    expect(swipeStep(-60, 90)).toBe(0)
  })
})
