import DecisionSheet from './DecisionSheet'

// "Mark as received?" for an item offer (US13). Saved as 'confirmed'; no e-receipt is made.
// progress: from progressAfterConfirm(), or null.
export default function ReceiveOfferSheet({ pledge, progress, busy, error, onCancel, onConfirm }) {
  const itemName = pledge.wishlist_items?.name ?? 'this item'
  return (
    <DecisionSheet
      title="Mark as received?"
      actionLabel="Mark as received"
      busyLabel="Saving…"
      busy={busy}
      error={error}
      onCancel={onCancel}
      onConfirm={onConfirm}
      cy="receive"
    >
      <p className="text-ink">
        {itemName} × {pledge.qty} from {pledge.donor_name}. Only do this once the item is at the home.
      </p>
      {progress && (
        <p className="mt-4 rounded-xl bg-accent px-4 py-3 text-sm text-brand" data-cy="confirm-progress-note">
          Wishlist progress for {itemName} will change from {progress.before} of {progress.target} to {progress.after} of{' '}
          {progress.target}.
        </p>
      )}
      <p className="mt-4 text-sm text-muted">No e-receipt is made or emailed, because no money was received.</p>
    </DecisionSheet>
  )
}
