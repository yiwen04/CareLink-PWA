// Pure rules behind hooks/useAutoSwap.js, kept apart so they are easy to test.

// Which item to show, given the ids now in the banner and what was shown before
// ({ id, index }). The id wins, so a reordered list doesn't change the item.
// If that item is gone, show the one that took its place.
export function resolveCurrent(ids, previous) {
  if (ids.length === 0) return { id: null, index: 0 }
  const found = ids.indexOf(previous.id)
  const index = found >= 0 ? found : Math.min(previous.index, ids.length - 1)
  return { id: ids[index], index }
}

// The id `step` places away (1 = next, -1 = previous), going round at the ends
export function stepId(ids, currentId, step) {
  if (ids.length === 0) return null
  const from = Math.max(0, ids.indexOf(currentId))
  return ids[(from + step + ids.length) % ids.length]
}

// The timer only runs with something to swap to and nobody reading or stopping it
export function shouldSwap({ count, paused, held, hidden }) {
  return count > 1 && !paused && !held && !hidden
}

// A finger movement → 1 (next), -1 (previous) or 0 (a tap, or a scroll up/down)
export function swipeStep(dx, dy) {
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return 0
  return dx < 0 ? 1 : -1
}
