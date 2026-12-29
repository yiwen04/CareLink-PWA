import { Link } from 'react-router-dom'
import { formatDate, formatRM, pledgeAmount } from '../utils/format'
import { receiptOf, recentDate, recentLink, recentStatusLabel } from '../utils/recentDonations'
import { isItemPledge } from '../utils/delivery'
import OfferChips from './OfferChips'
import ReceiptChip from './ReceiptChip'

// One approved pledge or Kids Hero on the "Recent" tab (phone and tablet; a computer
// shows RecentTable). Tapping it opens the detail page, where the receipt can be
// viewed, issued or resent.
// row: from mergeRecent(), so it has kind: 'pledge' | 'hero'.
export default function RecentRow({ row }) {
  const isHero = row.kind === 'hero'
  const receipt = receiptOf(row)
  const item = row.wishlist_items
  const isItem = isItemPledge(row) // goods: no amount and never a receipt
  const amount = isHero ? row.amount : isItem ? null : pledgeAmount(row.qty, item?.unit_price)

  return (
    <Link
      {...recentLink(row)}
      className="block rounded-[22px] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(27,35,80,0.07)] transition active:scale-[0.98]"
      data-cy="recent-row"
    >
      <div className="flex justify-between gap-3 text-[17px] font-semibold">
        <h2 className="min-w-0 truncate">{row.donor_name}</h2>
        {amount != null && (
          <p className="shrink-0">
            {formatRM(amount)}
            {isHero && ' / month'}
          </p>
        )}
      </div>
      <p className="mt-0.5 text-[15px] text-muted">
        {isHero ? 'Kids Hero' : `${item?.name ?? 'Unknown item'} × ${row.qty}`} · {recentStatusLabel(row)}
      </p>
      {receipt && <p className="mt-0.5 text-sm text-muted">{receipt.receipt_no}</p>}
      <div className="mt-3 flex items-center justify-between gap-2">
        {isItem ? <OfferChips pledge={row} /> : <ReceiptChip receipt={receipt} />}
        {/* Heroes: active since; pledges: submitted */}
        <p className="text-[15px] text-muted">
          {isHero ? 'Since ' : ''}
          {formatDate(recentDate(row))}
        </p>
      </div>
    </Link>
  )
}
