import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const LOAD_ERROR = "Couldn't load the Kids Heroes numbers. Check your connection and try again."

// Admin: this month's Kids Heroes totals, from get_admin_overview
// (20261229150000_admin_overview.sql), which refuses anyone who is not an admin.
// Returns { overview, loading, error, reload }.
// overview: { month, hero_received, hero_promised, active_heroes }, or null while loading or failed.
export function useAdminOverview() {
  const [state, setState] = useState({ overview: null, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false // the admin left, or pressed "Try again"
    supabase.rpc('get_admin_overview').then(({ data, error }) => {
      if (ignore) return
      setState(error || !data ? { overview: null, error: LOAD_ERROR } : { overview: data, error: null })
    })
    return () => {
      ignore = true
    }
  }, [version])

  const reload = useCallback(() => {
    setState({ overview: null, error: null }) // show "Loading" again
    setVersion((v) => v + 1)
  }, [])

  return { ...state, loading: !state.overview && !state.error, reload }
}
