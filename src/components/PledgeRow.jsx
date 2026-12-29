import { Link } from 'react-router-dom'
import { formatDate, formatRM, pledgeAmount } from '../utils/format'
import { isStale } from '../utils/pledgeLimits'
import { deliveryLabel, isItemPledge } from '../utils/delivery'
import OfferChips from './OfferChips'
import PledgeNotes from './PledgeNotes'
import SlipChip from './SlipChip'

// One card on "Donations waiting" (phone and tablet; a computer shows PledgeTable).
// Tapping it opens the detail page, where the admin checks the
// receipt and then confirms or declines.
// availability: this item's totals (or undefined if unknown).
export default function PledgeRow({ pledge, availability }) {
  const item = pledge.wishlist_items // the embedded wish list item
  const isItem = isItemPledge(pledge) // goods: no amount and no slip
  const amount = isItem ? null : pledgeAmount(pledge.qty, item?.unit_price)
  const stale = isStale(pledge)

  return (
    <Link
      to={`/admin/donations/${pledge.id}`}
      className={`block rounded-[22px] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(27,35,80,0.07)] transition active:scale-[0.98] ${
        stale ? 'outline-2 -outline-offset-1 outline-urgent-text' : ''
      }`}
      data-cy="pledge-row"
    >
      <div className="flex justify-between gap-3 text-[17px] font-semibold">
        <h2 className="min-w-0 truncate">{pledge.donor_name}</h2>
        {amount !== null && <p className="shrink-0">{formatRM(amount)}</p>}
      </div>
      <p className="mt-0.5 text-[15px] text-muted">
        {item?.name ?? 'Unknown item'} × {pledge.qty}
      </p>
      {isItem && (
        <p className="mt-0.5 text-[15px] text-muted" data-cy="offer-expected">
          {deliveryLabel(pledge.delivery_method)}, expected {formatDate(pledge.expected_date)}
        </p>
      )}
      <PledgeNotes pledge={pledge} availability={availability} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {isItem ? <OfferChips pledge={pledge} /> : <SlipChip row={pledge} expected={amount} />}
        {stale && (
          <span className="rounded-full bg-urgent-bg px-3 py-1 text-sm font-semibold text-urgent-text" data-cy="pledge-stale">
            Stale
          </span>
        )}
        <p className="ml-auto text-[15px] text-muted">{formatDate(pledge.created_at)}</p>
      </div>
    </Link>
  )
}
