import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { countByStatus } from '../utils/heroMonthList'
import { pickerMonths } from '../utils/heroMonths'

const MONTHS = 6
const LOAD_ERROR = "Couldn't load this graph. Check your connection and try again."
const UPDATE_ERROR = "Couldn't update this graph, so its numbers may be old. Check your connection and try again."

// Admin: how many heroes have each status, for the latest 6 months.
// Only the counts are kept, no names or emails.
// reload() keeps the old counts on the page while it fetches again, and also when that fails.
// Returns { months, loading, error, reload }. months: newest first, so this month is
// months[0]: [{ period: '2027-01-01', counts: { all, paid, pending, not_paid, missed } }]
export function useHeroMonths() {
  const [state, setState] = useState({ months: null, error: null }) // null = nothing loaded yet
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false // the admin left, or a newer reload has started
    const periods = pickerMonths().slice(0, MONTHS)
    Promise.all(periods.map((period) => supabase.rpc('get_hero_month', { p_period: period }))).then((answers) => {
      if (ignore) return
      // One month missing would look like "no heroes", so then the whole graph fails
      if (answers.some((a) => a.error)) {
        setState(({ months }) => ({ months, error: months ? UPDATE_ERROR : LOAD_ERROR }))
        return
      }
      const months = periods.map((period, i) => ({ period, counts: countByStatus(answers[i].data ?? []) }))
      setState({ months, error: null })
    })
    return () => {
      ignore = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { months: state.months ?? [], loading: !state.months && !state.error, error: state.error, reload }
}
