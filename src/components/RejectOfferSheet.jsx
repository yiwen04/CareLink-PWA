import DecisionSheet from './DecisionSheet'

// "Reject this offer?" for an item that will not come (US13). Saved as 'rejected'.
export default function RejectOfferSheet({ pledge, busy, error, onCancel, onConfirm }) {
  return (
    <DecisionSheet
      title="Reject this offer?"
      actionLabel="Reject"
      busyLabel="Rejecting…"
      tone="danger"
      busy={busy}
      error={error}
      onCancel={onCancel}
      onConfirm={onConfirm}
      cy="reject"
    >
      <p className="text-ink">
        {pledge.donor_name}&apos;s offer of {pledge.wishlist_items?.name ?? 'this item'} × {pledge.qty} will be removed from
        the waiting list, and other donors can give this quantity again.
      </p>
      <p className="mt-2 font-semibold text-urgent-text">This can&apos;t be undone.</p>
    </DecisionSheet>
  )
}
