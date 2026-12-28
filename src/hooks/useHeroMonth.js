import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const LOAD_ERROR = "Couldn't load Kids Heroes. Check your connection and try again."

// Admin: every active hero's status for one month ("2027-01-01"), by name.
// get_hero_month (migration 20261228140000_hero_payments.sql) refuses anyone who is not an admin.
// reload() keeps the list on the page while it fetches again.
// Returns { rows, loading, error, reload }.
export function useHeroMonth(period) {
  // period: the month this answer belongs to, so another month's list is never shown
  const [state, setState] = useState({ period: null, rows: [], error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false // the admin left, or picked another month
    supabase.rpc('get_hero_month', { p_period: period }).then(({ data, error }) => {
      if (ignore) return
      setState({ period, rows: error ? [] : (data ?? []), error: error ? LOAD_ERROR : null })
    })
    return () => {
      ignore = true
    }
  }, [period, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  const loading = state.period !== period
  return { rows: loading ? [] : state.rows, loading, error: loading ? null : state.error, reload }
}
