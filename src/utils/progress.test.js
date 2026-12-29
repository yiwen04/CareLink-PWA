import { describe, expect, it } from 'vitest'
import { progressTo } from './progress'

describe('progressTo', () => {
  it('shows nothing given yet as 0%', () => {
    expect(progressTo(0, 12000)).toEqual({ bar: 0, text: '0%' })
  })

  it('shows a part of the target', () => {
    expect(progressTo(3000, 12000)).toEqual({ bar: 25, text: '25%' })
    expect(progressTo('6000.00', 12000)).toEqual({ bar: 50, text: '50%' })
  })

  it('never rounds a small amount to 0%, or an almost reached target to 100%', () => {
    expect(progressTo(30, 12000).text).toBe('<1%')
    expect(progressTo(11999, 12000).text).toBe('>99%')
  })

  it('shows a reached target as 100%', () => {
    expect(progressTo(100, 100)).toEqual({ bar: 100, text: '100%' })
  })

  it('keeps the bar full over the target, with the real percent as text', () => {
    expect(progressTo(18000, 12000)).toEqual({ bar: 100, text: '150%' })
  })

  it('gives nothing for a missing number, never 0', () => {
    expect(progressTo(null, 12000)).toBeNull()
    expect(progressTo(undefined, 12000)).toBeNull()
    expect(progressTo('abc', 12000)).toBeNull()
    expect(progressTo(50, 0)).toBeNull()
  })
})
