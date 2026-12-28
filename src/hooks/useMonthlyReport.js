import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Admin: the totals of one month ("2026-12-01"), from get_monthly_report
// (20261229090000_expenses.sql). The PDF uses the same function.
// Returns { report, loading, error, reload }.
export function useMonthlyReport(period) {
  // period: the month this answer belongs to, so another month's totals are never shown
  const [state, setState] = useState({ period: null, report: null, error: null })

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_monthly_report', { p_month: period })
    return {
      period,
      report: data ?? null,
      error: error || !data ? "Couldn't load the report. Check your connection and try again." : null,
    }
  }, [period])

  useEffect(() => {
    let ignore = false
    load().then((next) => {
      if (!ignore) setState(next)
    })
    return () => {
      ignore = true
    }
  }, [load])

  const reload = useCallback(async () => {
    setState({ period: null, report: null, error: null }) // show "Loading" again
    setState(await load())
  }, [load])

  const loading = state.period !== period
  return { report: loading ? null : state.report, loading, error: loading ? null : state.error, reload }
}
