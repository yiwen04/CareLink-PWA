// Loading / error / empty / list states for a "waiting" list.
// Used by every tab on Donations (Pledges, Kids Heroes, Recent).
// renderItem(item) draws one card. emptyTitle/emptyText: the empty message.
// table: optional, the same items as a table. Then a computer shows the table and hides the cards.
// getKey(item): React key, default item.id (Recent mixes two tables, so it passes its own).
export default function PendingList({
  items,
  loading,
  error,
  reload,
  emptyTitle,
  emptyText,
  renderItem,
  getKey = (item) => item.id,
  table,
  cy,
}) {
  if (loading) {
    return (
      <p className="mt-5 max-w-[640px] rounded-[22px] bg-white p-5 text-muted" data-cy={`${cy}-loading`}>
        Loading…
      </p>
    )
  }

  if (error) {
    return (
      <div className="mt-5 max-w-[640px] rounded-[22px] bg-urgent-bg p-5" role="alert" data-cy={`${cy}-error`}>
        <p className="text-urgent-text">{error}</p>
        <button
          onClick={reload}
          className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text"
        >
          Try again
        </button>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mt-5 max-w-[640px] rounded-[22px] bg-white p-5 md:p-6" data-cy={`${cy}-empty`}>
        <p className="font-semibold text-ink">{emptyTitle}</p>
        <p className="mt-1 text-sm text-muted">{emptyText}</p>
      </div>
    )
  }

  return (
    <>
      {table && <div className="mt-5 hidden lg:block">{table}</div>}
      <ul className={`mt-4 space-y-3 ${table ? 'lg:hidden' : ''}`} data-cy={`${cy}-list`}>
        {items.map((item) => (
          <li key={getKey(item)}>{renderItem(item)}</li>
        ))}
      </ul>
    </>
  )
}
