import { Link } from 'react-router-dom'
import { formatDate, formatRM } from '../utils/format'
import AdminTable from './AdminTable'
import SlipChip from './SlipChip'

const COLUMNS = [
  { label: 'Donor' },
  { label: 'Gift' },
  { label: 'Amount', align: 'right' },
  { label: 'Slip' },
  { label: 'Signed up' },
  { label: 'Check', hidden: true },
]

// Kids Heroes waiting, as a table (computer). Same details as the HeroRow cards.
export default function HeroTable({ heroes }) {
  return (
    <AdminTable caption="Kids Heroes waiting to be checked" columns={COLUMNS} cy="heroes-table">
      {heroes.map((hero) => (
        <tr key={hero.id} data-cy="hero-table-row">
          <th scope="row" className="font-semibold wrap-anywhere">
            {hero.donor_name}
            <p className="mt-0.5 text-sm font-normal text-muted">{hero.donor_email}</p>
          </th>
          <td>
            Kids Hero
            {hero.subscription_tiers?.is_custom && <p className="mt-0.5 text-sm text-muted">Custom amount</p>}
          </td>
          <td className="whitespace-nowrap text-right font-semibold tabular-nums">
            {formatRM(hero.amount)}
            <p className="mt-0.5 text-sm font-normal text-muted">/ month</p>
          </td>
          <td>
            <SlipChip row={hero} expected={hero.amount} />
          </td>
          <td className="whitespace-nowrap text-muted">{formatDate(hero.created_at)}</td>
          <td className="text-right">
            <Link
              to={`/admin/heroes/${hero.id}`}
              aria-label={`Check ${hero.donor_name}`}
              className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-primary underline hover:text-brand"
              data-cy="hero-table-check"
            >
              Check
            </Link>
          </td>
        </tr>
      ))}
    </AdminTable>
  )
}
