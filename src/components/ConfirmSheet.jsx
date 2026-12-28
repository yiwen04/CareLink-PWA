import BottomSheet from './BottomSheet'

// "Are you sure?" pop-up with Cancel and one action.
// danger: a red button. children: what will happen. busy: true while saving.
export default function ConfirmSheet({ title, action, busyLabel, danger = false, busy = false, error, onCancel, onConfirm, children }) {
  // While saving, ignore taps on the dark background / Close
  const close = () => {
    if (!busy) onCancel()
  }

  return (
    <BottomSheet title={title} onClose={close}>
      <div className="space-y-2 text-ink">{children}</div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="sheet-error">
          {error}
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={close}
          disabled={busy}
          className="min-h-12 rounded-full border-2 border-primary px-3 font-display font-semibold text-primary transition-colors hover:bg-white disabled:opacity-60"
          data-cy="sheet-cancel"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`min-h-12 rounded-full px-3 font-display font-semibold text-white disabled:opacity-60 ${
            danger ? 'bg-urgent-text transition-opacity hover:opacity-90' : 'bg-primary transition-colors hover:bg-brand'
          }`}
          data-cy="sheet-confirm"
        >
          {busy ? busyLabel : action}
        </button>
      </div>
    </BottomSheet>
  )
}
