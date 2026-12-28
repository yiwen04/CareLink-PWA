import { useDialog } from '../hooks/useDialog'

// Every pop-up in the app. Phone: slides up from the bottom. From md (768px):
// a centred window. Closes with Close, Escape or a tap on the dark background.
export default function BottomSheet({ title, onClose, children }) {
  const boxRef = useDialog(onClose)

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center md:items-center md:p-6">
      {/* dark background: tap to close */}
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />

      {/* the glass sheet (glass-strong keeps text readable) */}
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bottom-sheet-title"
        data-cy="bottom-sheet"
        className="glass-strong relative max-h-[90vh] w-full max-w-md animate-slide-up overflow-y-auto rounded-t-[32px] p-5 pb-[calc(2rem+env(safe-area-inset-bottom))] outline-none motion-reduce:animate-none md:max-w-lg md:animate-window-in md:rounded-[32px] md:p-8"
      >
        {/* grab handle (phone only) */}
        <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted/30 md:hidden" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="bottom-sheet-title" className="font-display text-xl font-bold tracking-[-0.02em] text-brand md:text-2xl">{title}</h2>
          <button type="button" onClick={onClose} className="-mr-2 min-h-11 shrink-0 rounded-full px-2 font-semibold text-primary hover:underline">Close</button>
        </div>
        {children}
      </div>
    </div>
  )
}
