import { confirmCheck, isStale } from '../utils/pledgeLimits'

// The small lines under a pledged item: needed / confirmed, and the warnings.
// Shared by the card (PledgeRow) and the table (PledgeTable).
// availability: this item's totals (or undefined if unknown).
export default function PledgeNotes({ pledge, availability }) {
  const check = confirmCheck(availability, pledge.qty)
  return (
    <>
      {/* How much the item needs vs how much is already confirmed */}
      {check.known && (
        <p className="mt-0.5 text-sm font-normal text-muted" data-cy="pledge-needed-confirmed">
          Needed {check.needed} / Confirmed {check.confirmed}
        </p>
      )}
      {check.exceeds && (
        <p className="mt-0.5 text-sm font-semibold text-urgent-text" data-cy="pledge-exceeds">
          This would exceed the amount needed
        </p>
      )}
      {isStale(pledge) && (
        <p className="mt-0.5 text-sm text-urgent-text">No receipt after 2 days. Decline to free the quantity.</p>
      )}
    </>
  )
}
