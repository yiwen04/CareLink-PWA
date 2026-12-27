import { useEffect, useRef, useState } from 'react'

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

// Open pop-ups, oldest first. Only the last one (on top) listens to the keyboard,
// so Escape on the enlarged QR closes the QR and not the pop-up behind it.
const openDialogs = []

// Keyboard behaviour shared by every pop-up:
// - focus moves into the pop-up, and back to the button that opened it on close
// - Escape calls onClose (the caller ignores it while saving)
// - Tab stays inside the pop-up
// Returns a ref for the pop-up's box, which needs tabIndex={-1}.
export function useDialog(onClose) {
  const boxRef = useRef(null)
  const closeRef = useRef(onClose)

  // Read while rendering: autoFocus inside the pop-up moves the focus before effects run
  const [openedBy] = useState(() => document.activeElement)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const box = boxRef.current
    // When one pop-up replaces another, the button that opened this one is already
    // gone. The old pop-up has just returned the focus, so use that place instead.
    const returnTo = openedBy?.isConnected ? openedBy : document.activeElement
    if (!box.contains(document.activeElement)) box.focus()
    openDialogs.push(box)

    function handleKey(e) {
      if (openDialogs.at(-1) !== box || e.isComposing) return
      if (e.key === 'Escape') {
        e.preventDefault()
        closeRef.current()
      } else if (e.key === 'Tab') {
        const items = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)
        const active = document.activeElement
        const edge = e.shiftKey ? items[0] : items.at(-1)
        const outside = !box.contains(active) || active === box
        if (active === edge || (outside && (e.shiftKey || active !== box)) || items.length === 0) {
          e.preventDefault()
          ;(e.shiftKey ? items.at(-1) : items[0])?.focus()
        }
      }
    }
    document.addEventListener('keydown', handleKey)

    return () => {
      document.removeEventListener('keydown', handleKey)
      openDialogs.splice(openDialogs.indexOf(box), 1)
      // Still on the page: React's development double-run, not a real close
      if (box.isConnected) return
      const active = document.activeElement
      if (!active || active === document.body) returnTo?.focus?.()
    }
  }, [openedBy])

  return boxRef
}
