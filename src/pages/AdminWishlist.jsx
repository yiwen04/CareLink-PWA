import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAdminWishlist } from '../hooks/useAdminWishlist'
import { useArchiveItems } from '../hooks/useArchiveItems'
import { useFlashMessage } from '../hooks/useFlashMessage'
import AdminItemRow from '../components/AdminItemRow'
import AdminItemTable from '../components/AdminItemTable'
import ArchiveConfirm from '../components/ArchiveConfirm'
import { itemCount, toggleId } from '../utils/selection'

// Admin: list of active wish list items (Figma "9 Admin wishlist manager").
// Normal mode: tap a row to edit it, "+ Add item" to add one.
// Select mode: tick rows, then "Archive (n)" archives them all at once.
export default function AdminWishlist() {
  const { items, loading, error, reload } = useAdminWishlist()
  const { archive, archiving, archiveError, clearError } = useArchiveItems()

  // Green success message. Starts with the message passed from the form
  // after saving (e.g. 'Saved "Rice".'), and is reused after archiving.
  const [flash, setFlash] = useFlashMessage()

  // Select mode
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState(() => new Set()) // ids of ticked rows
  const [confirming, setConfirming] = useState(false) // is the "Are you sure?" sheet open

  function startSelecting() {
    setFlash(null)
    setSelecting(true)
  }

  function stopSelecting() {
    setSelecting(false)
    setSelected(new Set())
  }

  function toggle(id) {
    setSelected((current) => toggleId(current, id))
  }

  function openConfirm() {
    clearError()
    setConfirming(true)
  }

  async function confirmArchive() {
    const count = await archive([...selected])
    if (count === null) return // failed: keep the sheet + ticks so they can retry
    setConfirming(false)
    stopSelecting()
    setFlash(`Archived ${itemCount(count)}.`)
    await reload() // fetch the list again; archived items are gone from it
  }

  const hasItems = !loading && !error && items.length > 0

  return (
    <div>
      {/* Title. The main button sits beside it on a computer, and floats above the bottom
          bar on a phone: "Archive (n)" in select mode, otherwise "+ Add item". */}
      <div className="lg:flex lg:items-center lg:justify-between lg:gap-6">
        <h1 className="font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">Manage wishlist</h1>
        {selecting && hasItems ? (
          <div className="fixed inset-x-0 bottom-24 z-10 mx-auto max-w-md px-4 pb-[env(safe-area-inset-bottom)] lg:static lg:mx-0 lg:p-0">
            <button
              type="button"
              onClick={openConfirm}
              disabled={selected.size === 0}
              className="min-h-12 w-full rounded-full bg-urgent-text px-6 font-display font-semibold text-white shadow-lg disabled:bg-muted lg:w-auto lg:shadow-none"
              data-cy="admin-archive-button"
            >
              Archive ({selected.size})
            </button>
          </div>
        ) : (
          <Link
            to="/admin/wishlist/new"
            className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-5 z-10 flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 font-display font-semibold text-white shadow-lg transition hover:bg-brand active:scale-95 lg:static lg:shadow-none"
            data-cy="admin-add-item"
          >
            <span aria-hidden="true" className="text-xl leading-none">+</span>
            Add item
          </Link>
        )}
      </div>

      {flash && (
        <p role="status" className="mt-4 rounded-xl bg-green-100 px-4 py-3 text-sm text-green-800" data-cy="admin-wishlist-flash">
          {flash}
        </p>
      )}

      {/* Loading state */}
      {loading && (
        <p className="mt-5 max-w-[640px] rounded-[22px] bg-white p-5 text-muted" data-cy="admin-wishlist-loading">
          Loading items…
        </p>
      )}

      {/* Error state, with a way to retry */}
      {!loading && error && (
        <div className="mt-5 max-w-[640px] rounded-[22px] bg-urgent-bg p-5" role="alert" data-cy="admin-wishlist-error">
          <p className="text-urgent-text">{error}</p>
          <button
            onClick={reload}
            className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text"
          >
            Try again
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && items.length === 0 && (
        <div className="mt-5 max-w-[640px] rounded-[22px] bg-white p-5 md:p-6" data-cy="admin-wishlist-empty">
          <p className="font-semibold text-ink">No items yet</p>
          <p className="mt-1 text-sm text-muted">Tap “Add item” to post the first need.</p>
        </div>
      )}

      {/* The list */}
      {hasItems && (
        <>
          {/* Toolbar: count on the left, Select / Cancel on the right */}
          <div className="mt-2 flex items-center justify-between lg:mt-4">
            <p className="text-muted" data-cy="admin-wishlist-count">
              {selecting ? `${selected.size} selected` : itemCount(items.length)}
            </p>
            <button
              type="button"
              onClick={selecting ? stopSelecting : startSelecting}
              className="min-h-11 px-1 font-semibold text-primary hover:underline"
              data-cy="admin-select-toggle"
            >
              {selecting ? 'Cancel' : 'Select'}
            </button>
          </div>

          <div className="mt-2 hidden lg:block">
            <AdminItemTable items={items} selecting={selecting} selected={selected} onToggle={toggle} />
          </div>

          {/* pb-16 keeps the last row from hiding under the floating button */}
          <ul className="mt-1 space-y-3 pb-16 lg:hidden" data-cy="admin-wishlist-list">
            {items.map((item) => (
              <li key={item.id}>
                <AdminItemRow
                  item={item}
                  selecting={selecting}
                  selected={selected.has(item.id)}
                  onToggle={toggle}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      {confirming && (
        <ArchiveConfirm
          count={selected.size}
          archiving={archiving}
          error={archiveError}
          onCancel={() => setConfirming(false)}
          onConfirm={confirmArchive}
        />
      )}
    </div>
  )
}
