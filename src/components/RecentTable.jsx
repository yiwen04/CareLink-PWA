import { Link } from 'react-router-dom'
import { formatDate, formatRM, pledgeAmount } from '../utils/format'
import { receiptOf, recentDate, recentLink, recentStatusLabel } from '../utils/recentDonations'
import AdminTable from './AdminTable'
import { isItemPledge } from '../utils/delivery'
import OfferChips from './OfferChips'
import ReceiptChip from './ReceiptChip'

const COLUMNS = [
  { label: 'Donor' },
  { label: 'Item' },
  { label: 'Amount', align: 'right' },
  { label: 'Status' },
  { label: 'E-receipt' },
  { label: 'Date' },
  { label: 'Open', hidden: true },
]

// Approved donations, as a table (computer). Same details as the RecentRow cards.
// rows: from mergeRecent(), so each has kind: 'pledge' | 'hero'.
export default function RecentTable({ rows }) {
  return (
    <AdminTable caption="Approved donations, newest first" columns={COLUMNS} cy="recent-table">
      {rows.map((row) => {
        const isHero = row.kind === 'hero'
        const receipt = receiptOf(row)
        const item = row.wishlist_items
        const isItem = isItemPledge(row) // goods: no amount and never a receipt
        const amount = isHero ? row.amount : isItem ? null : pledgeAmount(row.qty, item?.unit_price)
        return (
          <tr key={row.key} data-cy="recent-table-row">
            <th scope="row" className="font-semibold wrap-anywhere">
              {row.donor_name}
              <p className="mt-0.5 text-sm font-normal text-muted">{row.donor_email}</p>
            </th>
            <td>{isHero ? 'Kids Hero' : `${item?.name ?? 'Unknown item'} × ${row.qty}`}</td>
            <td className="whitespace-nowrap text-right font-semibold tabular-nums">
              {amount != null ? formatRM(amount) : '—'}
              {isHero && <p className="mt-0.5 text-sm font-normal text-muted">/ month</p>}
            </td>
            <td>{recentStatusLabel(row)}</td>
            <td>
              {isItem ? <OfferChips pledge={row} /> : <ReceiptChip receipt={receipt} />}
              {receipt && <p className="mt-1 whitespace-nowrap text-sm text-muted">{receipt.receipt_no}</p>}
            </td>
            <td className="whitespace-nowrap text-muted">
              {isHero && <span className="block text-sm">Since</span>}
              {formatDate(recentDate(row))}
            </td>
            <td className="text-right">
              <Link
                {...recentLink(row)}
                aria-label={`Open ${row.donor_name}`}
                className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-primary underline hover:text-brand"
                data-cy="recent-table-open"
              >
                Open
              </Link>
            </td>
          </tr>
        )
      })}
    </AdminTable>
  )
}
