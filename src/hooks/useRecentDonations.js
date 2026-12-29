import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { mergeRecent } from '../utils/recentDonations'

const LIMIT = 30
// "donation_receipts(...)" is an embed: each receipt points at its pledge or
// subscription (one receipt each), so Supabase attaches it in the same request.
const RECEIPT_EMBED = 'donation_receipts(receipt_no, email_status)'

function fetchRecent() {
  return Promise.all([
    supabase
      .from('pledges')
      .select(`id, donor_name, donor_email, qty, status, pledge_type, created_at, wishlist_items(name, unit_price), ${RECEIPT_EMBED}`)
      .in('status', ['confirmed', 'redirected'])
      .order('created_at', { ascending: false })
      .limit(LIMIT),
    supabase
      .from('subscriptions')
      .select(`id, donor_name, donor_email, amount, status, created_at, started_at, ${RECEIPT_EMBED}`)
      .eq('status', 'active')
      .order('started_at', { ascending: false, nullsFirst: false })
      .limit(LIMIT),
  ])
}

const LOAD_ERROR = "Couldn't load recent donations. Check your connection and try again."

// Admin "Recent" tab: the latest approved pledges (confirmed / redirected)
// and active Kids Heroes, newest first, each with its e-receipt status.
// Returns { rows, loading, error, reload }.
export function useRecentDonations() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const applyResult = useCallback(([pledgeResult, heroResult]) => {
    if (pledgeResult.error || heroResult.error) {
      setError(LOAD_ERROR)
    } else {
      setRows(mergeRecent(pledgeResult.data, heroResult.data, LIMIT))
      setError(null)
    }
    setLoading(false)
  }, [])

  // Load once; ignore the answer if the admin already left
  useEffect(() => {
    let ignore = false
    fetchRecent().then((result) => {
      if (!ignore) applyResult(result)
    })
    return () => {
      ignore = true
    }
  }, [applyResult])

  const reload = useCallback(async () => {
    applyResult(await fetchRecent())
  }, [applyResult])

  return { rows, loading, error, reload }
}
