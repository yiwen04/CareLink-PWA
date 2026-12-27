import { getBadge } from './badge'
import { remainingQty, reservedPercent, reservedQty } from './pledgeLimits'

// How many items the "Most needed items" banner shows
export const BANNER_MAX = 3

// Everything the wish list shows about one item.
// Completed = confirmed all needed. Fully pledged = confirmed + pending cover it
// all (nothing is left to pledge, but the admin still has to confirm).
// isClosed = either of those: it can't be pledged any more.
export function describeItem(item) {
  const isCompleted = item.pledged_qty >= item.target_qty
  const reserved = reservedQty(item, item.availability)
  const isFullyPledged = !isCompleted && remainingQty(item, item.availability) === 0
  const left = Math.max(0, item.target_qty - reserved)

  return {
    isFullyPledged,
    isClosed: isCompleted || isFullyPledged,
    badge: isFullyPledged ? { label: 'Fully pledged', style: 'bg-accent text-brand' } : getBadge(item),
    percent: reservedPercent(reserved, item.target_qty),
    pledgedText: `${reserved} / ${item.target_qty} pledged`,
    leftText: left > 0 ? `${left} left` : null,
  }
}

// The first few items that can still be pledged. Keeps the order it is given,
// so pass a list already sorted by urgency.
export function mostNeeded(items, max = BANNER_MAX) {
  return items.filter((item) => !describeItem(item).isClosed).slice(0, max)
}
