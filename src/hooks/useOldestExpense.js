import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Admin: the date of the oldest expense ("2026-10-03"), for how far back the month
// pickers go. null while loading, without expenses, or if it couldn't be loaded:
// the picker then simply starts at November 2026.
export function useOldestExpense() {
  const [date, setDate] = useState(null)

  useEffect(() => {
    let ignore = false
    supabase
      .from('expenses')
      .select('expense_date')
      .not('expense_date', 'is', null)
      .order('expense_date')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!ignore) setDate(data?.expense_date ?? null)
      })
    return () => {
      ignore = true
    }
  }, [])

  return date
}
