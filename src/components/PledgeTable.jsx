import { Link } from 'react-router-dom'
import { formatDate, formatRM, pledgeAmount } from '../utils/format'
import { isStale } from '../utils/pledgeLimits'
import { deliveryLabel, isItemPledge } from '../utils/delivery'
import AdminTable from './AdminTable'
import OfferChips from './OfferChips'
import PledgeNotes from './PledgeNotes'
import SlipChip from './SlipChip'

const COLUMNS = [
  { label: 'Donor' },
  { label: 'Item' },
  { label: 'Amount', align: 'right' },
  { label: 'Slip' },
  { label: 'Sent' },
  { label: 'Check', hidden: true },
]

// Pledges waiting, as a table (computer). Same details as the PledgeRow cards.
// availability: Map of item id → totals.
export default function PledgeTable({ pledges, availability }) {
  return (
    <AdminTable caption="Pledges waiting to be checked" columns={COLUMNS} cy="donations-table">
      {pledges.map((pledge) => {
        const item = pledge.wishlist_items
        const isItem = isItemPledge(pledge) // goods: no amount and no slip
        const amount = isItem ? null : pledgeAmount(pledge.qty, item?.unit_price)
        return (
          <tr key={pledge.id} data-cy="pledge-table-row">
            <th scope="row" className="font-semibold wrap-anywhere">
              {pledge.donor_name}
              <p className="mt-0.5 text-sm font-normal text-muted">{pledge.donor_email}</p>
            </th>
            <td>
              {item?.name ?? 'Unknown item'} × {pledge.qty}
              {isItem && (
                <p className="mt-0.5 text-sm text-muted">
                  {deliveryLabel(pledge.delivery_method)}, expected {formatDate(pledge.expected_date)}
                </p>
              )}
              <PledgeNotes pledge={pledge} availability={availability.get(pledge.wishlist_item_id)} />
            </td>
            <td className="whitespace-nowrap text-right font-semibold tabular-nums">{amount !== null ? formatRM(amount) : '—'}</td>
            <td>
              <div className="flex flex-col items-start gap-1.5">
                {isItem ? <OfferChips pledge={pledge} /> : <SlipChip row={pledge} expected={amount} />}
                {isStale(pledge) && (
                  <span className="rounded-full bg-urgent-bg px-3 py-1 text-sm font-semibold text-urgent-text">Stale</span>
                )}
              </div>
            </td>
            <td className="whitespace-nowrap text-muted">{formatDate(pledge.created_at)}</td>
            <td className="text-right">
              <Link
                to={`/admin/donations/${pledge.id}`}
                aria-label={`Check ${pledge.donor_name}`}
                className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-primary underline hover:text-brand"
                data-cy="pledge-table-check"
              >
                Check
              </Link>
            </td>
          </tr>
        )
      })}
    </AdminTable>
  )
}
