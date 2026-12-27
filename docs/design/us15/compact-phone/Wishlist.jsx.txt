import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { sortByUrgency } from '../utils/badge'
import { mostNeeded } from '../utils/wishlist'
import ItemTile from '../components/ItemTile'
import NeedBanner from '../components/NeedBanner'
import PageTitle from '../components/PageTitle'

// Loading, error and empty messages: a white card that doesn't stretch on a computer
const messageCard = 'max-w-[640px] rounded-[22px] bg-white p-6'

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

      {loading && <p className={`${messageCard} text-muted`}>Loading wish list…</p>}
      {error && (
        <p role="alert" className={`${messageCard} text-urgent-text`}>Couldn't load the wish list. Please try again later.</p>
      )}
      {!loading && !error && items.length === 0 && (
        <p className={`${messageCard} text-muted`}>No needs right now. Thank you for your support!</p>
      )}

      {/* 3. The banner, then every item (also the ones in the banner) */}
      {items.length > 0 && (
        <>
          <NeedBanner items={mostNeeded(items)} />

          <h2 className="mt-6 font-display text-[22px] font-bold tracking-[-0.02em] text-brand lg:mt-16 lg:text-3xl">All items</h2>
          <div className="mt-2.5 grid gap-2 md:gap-3 md:grid-cols-2 lg:mt-6 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
            {items.map((item) => (
              <ItemTile key={item.id} item={item} />
            ))}
          </div>
        </>
      )}

      {/* Invitation to give monthly */}
      <section className="mt-9 flex items-center gap-4 lg:mt-[72px] lg:gap-6">
        <img
          src="/badges/carelink-badge-kids-hero-256.png"
          alt=""
          width="112"
          height="112"
          loading="lazy"
          className="h-[88px] w-[88px] shrink-0 object-contain lg:order-1 lg:h-28 lg:w-28"
        />
        <div className="lg:flex-1">
          <h2 className="font-display text-[21px] font-bold leading-tight tracking-[-0.02em] text-brand lg:text-4xl lg:tracking-[-0.03em]">
            Give every month as a Kids Hero
          </h2>
          <p className="mt-2.5 hidden text-[17px] lg:block">Give monthly. Help the home plan ahead.</p>
          <Link to="/kids-heroes" data-cy="wishlist-monthly-link" className="inline-block py-3 font-semibold text-primary hover:underline lg:hidden">
            See monthly giving
          </Link>
        </div>
        <Link
          to="/kids-heroes"
          data-cy="wishlist-monthly-button"
          className="order-2 hidden shrink-0 rounded-full border-2 border-primary px-6 py-3 font-display font-semibold text-primary transition-colors hover:bg-primary hover:text-white lg:block"
        >
          See monthly giving
        </Link>
      </section>
    </div>
  )
}
