import { Link } from 'react-router-dom'
import { getBadge, getPercent } from '../utils/badge'

// One card on the admin wish list (phone and tablet; a computer shows AdminItemTable).
// Normal mode: the whole card is a link to the edit page.
// Select mode: the whole card is a checkbox.
export default function AdminItemRow({ item, selecting, selected, onToggle }) {
  const badge = getBadge(item)
  const isCompleted = badge.label === 'Completed'

  // The inside of the card is the same in both modes
  const details = (
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-[17px] font-semibold break-words">{item.name}</h2>
        <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold leading-tight ${badge.style}`}>{badge.label}</span>
      </div>
      <div className="mt-2 h-2 w-full rounded-full bg-line">
        <div className={`h-full rounded-full ${isCompleted ? 'bg-green-700' : 'bg-primary'}`} style={{ width: `${getPercent(item)}%` }} />
      </div>
      <p className="mt-1.5 flex justify-between gap-3 text-sm text-muted">
        <span>
          {item.pledged_qty} of {item.target_qty} pledged
        </span>
        <span>{item.item_type}</span>
      </p>
    </div>
  )

  const rowClass =
    'flex items-center gap-3 rounded-[22px] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(27,35,80,0.07)] transition active:scale-[0.98]'

  if (selecting) {
    // <label> around a real checkbox: tapping anywhere on the card ticks it
    return (
      <label
        className={`${rowClass} cursor-pointer ${selected ? 'outline-2 -outline-offset-1 outline-primary' : ''}`}
        data-cy="admin-wishlist-row"
      >
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggle(item.id)}
          aria-label={`Select ${item.name}`}
          className="h-5 w-5 shrink-0 accent-primary"
          data-cy="admin-row-checkbox"
        />
        {details}
      </label>
    )
  }

  return (
    <Link to={`/admin/wishlist/${item.id}`} className={rowClass} data-cy="admin-wishlist-row">
      {details}
    </Link>
  )
}
