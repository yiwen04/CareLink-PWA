import DetailRow from './DetailRow'
import OfferChips from './OfferChips'
import { deliveryLabel } from '../utils/delivery'
import { formatDate } from '../utils/format'

// How and when the item comes. Shown to the admin instead of the transfer receipt (US13).
export default function DeliveryCard({ pledge }) {
  return (
    <div className="rounded-[22px] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(27,35,80,0.07)]" data-cy="donation-delivery">
      <div className="flex flex-wrap gap-2">
        <OfferChips pledge={pledge} />
      </div>
      <dl className="mt-1">
        <DetailRow label="Delivery">{deliveryLabel(pledge.delivery_method)}</DetailRow>
        <DetailRow label="Expected date">{formatDate(pledge.expected_date)}</DetailRow>
        <DetailRow label="Reference">{pledge.id.slice(0, 8).toUpperCase()}</DetailRow>
      </dl>
      <p className="mt-1 text-sm text-muted">
        The expected date is the donor&apos;s plan. The reference should be on the parcel. Items do not get an e-receipt.
      </p>
    </div>
  )
}
