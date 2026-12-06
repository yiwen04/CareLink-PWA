import { Link } from 'react-router-dom'
import { formatDate, formatRM, pledgeAmount } from '../utils/format'
import { receiptChipKind, receiptOf, recentDate } from '../utils/recentDonations'

const STATUS = {
  confirmed: 'Confirmed',
  redirected: 'General Fund',
  active: 'Active',
}

const RECEIPT_CHIPS = {
  sent: { label: '✉️ Receipt sent', className: 'bg-green-100 text-green-800' },
  failed: { label: '⚠️ Email failed', className: 'bg-urgent-bg text-urgent-text' },
  pending: { label: '⏳ Receipt pending', className: 'bg-needed-bg text-needed-text' },
  none: { label: '❔ No receipt', className: 'bg-white/70 text-muted' },
}

// Where the detail page's "Back" link should return to
const BACK = '/admin/donations?tab=recent'

// One approved pledge or Kids Hero on the "Recent" tab (same card style as PledgeRow).
// Tapping it opens the detail page, where the receipt can be viewed, issued or resent.
// row: from mergeRecent(), so it has kind: 'pledge' | 'hero'.
export default function RecentRow({ row }) {
  const isHero = row.kind === 'hero'
  const receipt = receiptOf(row)
  const chip = RECEIPT_CHIPS[receiptChipKind(receipt)]
  const item = row.wishlist_items
  const amount = isHero ? row.amount : pledgeAmount(row.qty, item?.unit_price)

  return (
    <Link
      to={isHero ? `/admin/heroes/${row.id}` : `/admin/donations/${row.id}`}
      state={{ back: BACK }}
      className="flex items-center gap-3 glass rounded-[22px] p-4 transition active:scale-[0.98]"
      data-cy="recent-row"
    >
      <div className="min-w-0 flex-1">
        {/* Donor + status / receipt chips */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate font-semibold text-ink">{row.donor_name}</h2>
            <p className="truncate text-sm text-muted">{row.donor_email}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-brand">
              {STATUS[row.status] ?? row.status}
            </span>
            <span
              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${chip.className}`}
              data-cy={`recent-receipt-${receiptChipKind(receipt)}`}
            >
              {chip.label}
            </span>
          </div>
        </div>

        {/* What it was */}
        <p className="mt-3 text-ink">
          {isHero ? 'Kids Hero' : `${item?.name ?? 'Unknown item'} × ${row.qty}`}
        </p>
        {receipt && <p className="mt-1 text-sm text-muted">{receipt.receipt_no}</p>}

        {/* Amount + date (heroes: active since; pledges: submitted) */}
        <div className="mt-2 flex items-baseline gap-3">
          {amount != null && (
            <p className="font-bold text-ink">
              {formatRM(amount)}
              {isHero && ' / month'}
            </p>
          )}
          <p className="ml-auto text-sm text-muted">
            {isHero ? 'Since ' : ''}
            {formatDate(recentDate(row))}
          </p>
        </div>
      </div>

      <span aria-hidden="true" className="text-2xl text-muted">›</span>
    </Link>
  )
}
