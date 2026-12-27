import { useEffect, useState } from 'react'
import { resolveCurrent, shouldSwap, stepId } from '../utils/autoSwap'

export const SWAP_MS = 6000

const REDUCED = '(prefers-reduced-motion: reduce)'

// Shows a list of ids one at a time, moving to the next every 6 seconds.
// ids: the item ids in order. It may change at any time (live updates).
// Returns:
//   currentId      the id to show (null when the list is empty)
//   paused, toggle the donor's own pause / play choice
//   show(id)       show this one and start the 6 seconds again
//   step(1 | -1)   next / previous, and start the 6 seconds again
//   setHeld(bool)  hold while the mouse is over it or it has keyboard focus
export function useAutoSwap(ids) {
  const [shown, setShown] = useState({ id: null, index: 0 })
  const [paused, setPaused] = useState(() => window.matchMedia(REDUCED).matches)
  const [held, setHeld] = useState(false)
  const [hidden, setHidden] = useState(() => document.hidden)
  const [restarts, setRestarts] = useState(0) // changes → the timer starts again

  // Keep up with live updates. Setting state while rendering is React's way to
  // adjust state to new props; it stops as soon as the two agree.
  const current = resolveCurrent(ids, shown)
  if (current.id !== shown.id || current.index !== shown.index) setShown(current)

  const nextId = stepId(ids, current.id, 1)
  const running = shouldSwap({ count: ids.length, paused, held, hidden })

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => setShown((s) => ({ ...s, id: nextId })), SWAP_MS)
    return () => clearTimeout(timer)
  }, [running, current.id, nextId, restarts])

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)

    // "Reduce motion" switched on while the page is open
    const media = window.matchMedia(REDUCED)
    const onMotion = () => media.matches && setPaused(true)
    media.addEventListener('change', onMotion)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      media.removeEventListener('change', onMotion)
    }
  }, [])

  function show(id) {
    setShown((s) => ({ ...s, id }))
    setRestarts((n) => n + 1)
  }

  return {
    currentId: current.id,
    paused,
    toggle: () => setPaused((p) => !p),
    show,
    step: (n) => show(stepId(ids, current.id, n)),
    setHeld,
  }
}
