import { Link } from 'react-router-dom'
import { getBadge, getPercent } from '../utils/badge'
import AdminTable from './AdminTable'

const COLUMNS = [{ label: 'Item' }, { label: 'Type' }, { label: 'Status' }, { label: 'Pledged' }]
const EDIT = { label: 'Edit', hidden: true }
const SELECT = { label: 'Select', hidden: true }

// The admin wish list as a table (computer). Same details as the AdminItemRow cards.
// Select mode: a checkbox in front of each item replaces the Edit link.
// selected: Set of ticked ids. onToggle(id): tick or untick one.
export default function AdminItemTable({ items, selecting, selected, onToggle }) {
  return (
    <AdminTable
      caption="Active wishlist items"
      columns={selecting ? [SELECT, ...COLUMNS] : [...COLUMNS, EDIT]}
      cy="admin-wishlist-table"
    >
      {items.map((item) => {
        const badge = getBadge(item)
        const checkboxId = `select-${item.id}`
        return (
          <tr key={item.id} className={selected.has(item.id) ? 'bg-accent' : ''} data-cy="admin-wishlist-table-row">
            {selecting && (
              <td className="w-12">
                <input
                  id={checkboxId}
                  type="checkbox"
                  checked={selected.has(item.id)}
                  onChange={() => onToggle(item.id)}
                  className="mt-0.5 h-5 w-5 cursor-pointer accent-primary"
                  data-cy="admin-table-checkbox"
                />
              </td>
            )}
            <th scope="row" className="font-semibold break-words">
              {/* In select mode the name ticks its checkbox too */}
              {selecting ? (
                <label htmlFor={checkboxId} className="block cursor-pointer">
                  <span className="sr-only">Select </span>
                  {item.name}
                </label>
              ) : (
                item.name
              )}
            </th>
            <td className="text-muted">{item.item_type}</td>
            <td>
              <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${badge.style}`}>{badge.label}</span>
            </td>
            <td className="w-[30%] min-w-36">
              <p className="tabular-nums">
                {item.pledged_qty} of {item.target_qty}
              </p>
              <div className="mt-2 h-2 rounded-full bg-line">
                <div
                  className={`h-full rounded-full ${badge.label === 'Completed' ? 'bg-green-700' : 'bg-primary'}`}
                  style={{ width: `${getPercent(item)}%` }}
                />
              </div>
            </td>
            {!selecting && (
              <td className="text-right">
                <Link
                  to={`/admin/wishlist/${item.id}`}
                  aria-label={`Edit ${item.name}`}
                  className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-primary underline hover:text-brand"
                  data-cy="admin-table-edit"
                >
                  Edit
                </Link>
              </td>
            )}
          </tr>
        )
      })}
    </AdminTable>
  )
}
