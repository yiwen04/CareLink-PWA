import { formatDate, formatRM } from '../utils/format'
import { deliveryLabel, isItemPledge } from '../utils/delivery'
import { donationTitle, receiptState, statusChip } from '../utils/myDonations'

// Chip colours, the same pills as HeroStatus
const TONES = {
  pending: 'bg-needed-bg text-needed-text',
  good: 'bg-green-100 text-green-800',
  bad: 'bg-urgent-bg text-urgent-text',
  info: 'bg-accent text-brand',
}

// The words before the date, for each kind of donation
const DATE_WORDS = { pledge: 'Pledged', subscription: 'Signed up', hero_payment: 'Recorded' }

// One pledge, Kids Heroes subscription or monthly gift on "My donations".
// row: from get_my_donations(). downloading: true while its PDF is opening.
// downloadError: message if opening the PDF failed. onDownload(row): open the PDF.
export default function DonationCard({ row, downloading, downloadError, onDownload }) {
  const chip = statusChip(row)
  const isItem = isItemPledge(row) // the donor sends the item itself (US13)
  const receipt = receiptState(row)
  const hasAmount = row.amount !== null && row.amount !== undefined

  return (
    <li className="rounded-[22px] bg-white p-4 shadow-[0_8px_24px_rgba(27,35,80,0.1)] md:p-5" data-cy="donation-card" data-kind={row.kind} data-status={row.status}>
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 font-semibold text-ink">{donationTitle(row)}</p>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${TONES[chip.tone]}`}
          data-cy="donation-status"
        >
          {chip.label}
        </span>
      </div>

      {hasAmount && (
        <p className="mt-1 text-xl font-bold text-brand">
          {formatRM(row.amount)}
          {row.kind === 'subscription' && <span className="text-sm font-semibold text-muted"> / month</span>}
        </p>
      )}
      <p className="mt-1 text-sm text-muted">
        {isItem ? 'Offered' : DATE_WORDS[row.kind]} on {formatDate(row.created_at)}
      </p>
      {isItem && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted" data-cy="donation-item">
          <span className="rounded-full bg-accent px-3 py-1 font-semibold text-brand">Item</span>
          <span>
            {deliveryLabel(row.delivery_method)}, expected {formatDate(row.expected_date)}
          </span>
        </div>
      )}
      {isItem && row.status === 'confirmed' && (
        <p className="mt-3 text-sm text-ink" data-cy="donation-item-thanks">
          Thank you! The home has received your item.
        </p>
      )}

      {receipt === 'download' && (
        <button
          type="button"
          onClick={() => onDownload(row)}
          disabled={downloading}
          className="mt-3 min-h-11 w-full rounded-full border-2 border-primary px-3 font-display text-[15px] font-semibold text-primary transition-colors hover:bg-accent disabled:opacity-50"
          data-cy="donation-receipt"
        >
          {downloading ? 'Opening…' : `Download e-receipt (${row.receipt_no})`}
        </button>
      )}
      {receipt === 'soon' && (
        <p className="mt-3 text-sm text-muted" data-cy="donation-receipt-soon">
          E-receipt coming soon
        </p>
      )}
      {downloadError && (
        <p role="alert" className="mt-2 text-sm text-urgent-text" data-cy="donation-receipt-error">
          {downloadError}
        </p>
      )}
    </li>
  )
}
