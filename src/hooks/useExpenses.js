import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { nextMonth } from '../utils/expense'

const COLUMNS = 'id, vendor, expense_date, total, category, status, created_at'
const LOAD_ERROR = "Couldn't load the expenses. Check your connection and try again."

// Admin: the expenses dated in one month ("2026-12-01"), newest first, and every
// draft, also the ones without a date.
// Returns { expenses, drafts, loading, error, reload }.
export function useExpenses(period) {
  // period: the month this answer belongs to, so another month's list is never shown
  const [state, setState] = useState({ period: null, expenses: [], drafts: [], error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false
    Promise.all([
      supabase
        .from('expenses')
        .select(COLUMNS)
        .gte('expense_date', period)
        .lt('expense_date', nextMonth(period))
        .order('expense_date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('expenses').select(COLUMNS).eq('status', 'draft').order('created_at', { ascending: false }),
    ]).then(([month, drafts]) => {
      if (ignore) return
      const failed = month.error || drafts.error
      setState({
        period,
        expenses: failed ? [] : month.data,
        drafts: failed ? [] : drafts.data,
        error: failed ? LOAD_ERROR : null,
      })
    })
    return () => {
      ignore = true
    }
  }, [period, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const loading = state.period !== period
  return {
    expenses: loading ? [] : state.expenses,
    drafts: state.drafts, // the same in every month
    loading,
    error: loading ? null : state.error,
    reload,
  }
}
