import { Link, useParams } from 'react-router-dom'
import { useWishlistItem } from '../hooks/useWishlistItem'
import ItemForm from '../components/ItemForm'

// One page for both /admin/wishlist/new and /admin/wishlist/:id.
// No id in the URL → adding. An id → editing that item.
export default function AdminItemForm() {
  const { id } = useParams()
  const isNew = !id
  const { item, loading, loadError, save } = useWishlistItem(id)

  return (
    <div className="max-w-[720px]">
      <Link to="/admin/wishlist" className="-mt-3 inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
        ← Back to list
      </Link>
      <h1 className="mt-1 font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">{isNew ? 'Add wishlist item' : 'Edit item'}</h1>

      {loading && <p className="mt-5 rounded-[22px] bg-white p-5 text-muted">Loading item…</p>}

      {!loading && loadError && (
        <p role="alert" className="mt-5 rounded-[22px] bg-urgent-bg p-5 text-urgent-text" data-cy="item-load-error">
          {loadError}
        </p>
      )}

      {/* On edit, show how far pledges have got (read-only) */}
      {!loading && item && (
        <p className="mt-2 text-muted lg:text-[17px]">
          {item.pledged_qty} of {item.target_qty} pledged
        </p>
      )}

      {/* key: a fresh, empty form whenever the item changes (e.g. edit → new) */}
      {!loading && !loadError && <ItemForm key={id ?? 'new'} item={item} save={save} />}
    </div>
  )
}
