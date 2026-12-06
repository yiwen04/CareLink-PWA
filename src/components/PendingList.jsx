// Loading / error / empty / list states for a "waiting" list.
// Used by every tab on Donations (Pledges, Kids Heroes, Recent).
// renderItem(item) draws one card. emptyTitle/emptyText: the empty message.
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
  cy,
}) {
  if (loading) {
    return (
      <p className="mt-6 text-muted" data-cy={`${cy}-loading`}>
        Loading…
      </p>
    )
  }

  if (error) {
    return (
      <div className="mt-6 rounded-2xl bg-urgent-bg p-4" role="alert" data-cy={`${cy}-error`}>
        <p className="text-sm text-urgent-text">{error}</p>
        <button
          onClick={reload}
          className="mt-3 rounded-full border border-urgent-text px-3 py-2 text-sm font-semibold text-urgent-text"
        >
          Try again
        </button>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mt-6 glass rounded-[22px] p-6 text-center" data-cy={`${cy}-empty`}>
        <p className="font-semibold text-ink">{emptyTitle}</p>
        <p className="mt-1 text-sm text-muted">{emptyText}</p>
      </div>
    )
  }

  return (
    <ul className="mt-4 space-y-4" data-cy={`${cy}-list`}>
      {items.map((item) => (
        <li key={getKey(item)}>{renderItem(item)}</li>
      ))}
    </ul>
  )
}
