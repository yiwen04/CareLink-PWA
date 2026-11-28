import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getBadge, sortByUrgency } from '../utils/badge'
import { progressLabel, remainingQty, reservedPercent, reservedQty } from '../utils/pledgeLimits'
import ItemTypeChip from '../components/ItemTypeChip'
import PageTitle from '../components/PageTitle'

export default function Wishlist() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    // 1. Load active items from Supabase
    async function load() {
      // Items and their reserved totals (confirmed + pending), fetched together.
      // If the totals fail, cards fall back to the confirmed count.
      const [{ data, error }, { data: totals }] = await Promise.all([
        supabase
          .from('wishlist_items')
          .select('*')
          .eq('status', 'active')
          .order('created_at', { ascending: true }),
        supabase.rpc('get_wishlist_availability'),
      ])

      if (error) {
        setError(error.message)
      } else {
        const byItem = new Map((totals ?? []).map((row) => [row.item_id, row]))
        const merged = data.map((item) => ({ ...item, availability: byItem.get(item.id) }))
        // 2. Sort: Urgent → Needed → Completed
        setItems(sortByUrgency(merged))
        setError(null)
      }
      setLoading(false)
    }

    load()

    // 4. Live updates: reload whenever an item changes in the database
    const channel = supabase
      .channel('wishlist-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wishlist_items' }, load)
      .subscribe()

    // Stop listening when the user leaves this page
    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return (
    <div>
      <PageTitle
        title="Wishlist"
        description="Everyday items the home needs. Pledge one and watch it fill up live."
      />

      {loading && <p className="mt-6 text-muted">Loading wish list…</p>}
      {error && <p className="mt-6 text-urgent-text">Couldn't load the wish list. Please try again later.</p>}
      {!loading && !error && items.length === 0 && (
        <p className="mt-6 text-muted">No needs right now. Thank you for your support!</p>
      )}

      {/* 3. One card per item */}
      <div className="mt-4 space-y-4">
        {items.map((item) => {
          // Completed = confirmed all needed. Fully pledged = confirmed + pending
          // cover it all (so nothing is left to pledge, but the admin still has to confirm).
          const isCompleted = item.pledged_qty >= item.target_qty
          const reserved = reservedQty(item, item.availability)
          const isFullyPledged = !isCompleted && remainingQty(item, item.availability) === 0
          const badge = isFullyPledged
            ? { label: 'Fully pledged', style: 'bg-accent text-brand' }
            : getBadge(item)
          const percent = reservedPercent(reserved, item.target_qty)

          const isClosed = isCompleted || isFullyPledged
          const Card = isClosed ? 'div' : Link

          return (
            <Card
              key={item.id}
              to={isClosed ? undefined : `/pledge/${item.id}`}
              data-cy={isFullyPledged ? 'wishlist-card-full' : 'wishlist-card'}
              aria-disabled={isClosed || undefined}
              className={`block rounded-2xl border border-line bg-white p-4 ${isClosed ? 'opacity-70' : 'transition active:scale-[0.98]'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-semibold text-ink">{item.name}</h2>
                  <div className="mt-1">
                    <ItemTypeChip type={item.item_type} />
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${badge.style}`}>
                  {badge.label}
                </span>
              </div>

              {item.description && <p className="mt-2 text-sm text-muted">{item.description}</p>}

              <div className="mt-3 h-2.5 w-full rounded-full bg-line">
                <div
                  className="h-2.5 rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-muted">
                {progressLabel(reserved, item.target_qty)}
              </p>
            </Card>
          )
        })}
      </div>
    </div>
  )
}