import BottomSheet from './BottomSheet'
import DetailRow from './DetailRow'
import { deliveryDetails } from '../config/delivery'
import { deliveryLabel } from '../utils/delivery'
import { formatDate } from '../utils/format'

// "Confirm your offer": what, how many, how and when. No payment details (US13).
// delivery: { method, date } (already checked).
export default function ConfirmOfferSheet({ itemName, qty, delivery, donor, busy, error, onClose, onConfirm }) {
  return (
    <BottomSheet title="Confirm your offer" onClose={() => !busy && onClose()}>
      <dl data-cy="offer-summary">
        <DetailRow label="Item">{itemName}</DetailRow>
        <DetailRow label="Quantity">{qty}</DetailRow>
        <DetailRow label="Delivery">{deliveryLabel(delivery.method)}</DetailRow>
        <DetailRow label="Expected date">{formatDate(delivery.date)}</DetailRow>
        <DetailRow label="Name">{donor.name.trim()}</DetailRow>
        <DetailRow label="Email">{donor.email.trim()}</DetailRow>
      </dl>

      <p className="mt-4 text-sm text-muted">
        We keep this quantity for you. Please contact {deliveryDetails.contactShortName} before you bring or send
        anything. You will see the contact details and the address next.
      </p>

      {error && (
        <p role="alert" data-cy="pledge-error" className="mt-4 text-sm text-urgent-text">
          {error}
        </p>
      )}

      <button
        type="button"
        data-cy="offer-confirm"
        onClick={onConfirm}
        disabled={busy}
        className="mt-6 min-h-14 w-full rounded-full bg-primary px-6 font-display text-[17px] font-semibold text-white transition-colors hover:bg-brand disabled:opacity-60 disabled:hover:bg-primary"
      >
        {busy ? 'Saving…' : 'Confirm offer'}
      </button>
    </BottomSheet>
  )
}
