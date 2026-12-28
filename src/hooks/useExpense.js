import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { EXPENSE_COLUMNS, readExpense, runningReading } from '../lib/expenses'

// Load ONE expense, and wait for the AI if it is reading the receipt right now.
// onRead(result): called when a reading ends, just before the new values show.
// Returns { expense, setExpense, loading, loadError, reading, readAgain }.
export function useExpense(id, onRead) {
  const [state, setState] = useState({ expense: null, loading: true, loadError: null })
  const [reading, setReading] = useState(() => !!runningReading(id))

  const fetchExpense = useCallback(
    () => supabase.from('expenses').select(EXPENSE_COLUMNS).eq('id', id).maybeSingle(),
    [id],
  )

  useEffect(() => {
    let ignore = false // the admin left
    // Taken now: it may finish while the expense is still loading
    const running = runningReading(id)

    async function load() {
      const { data, error } = await fetchExpense()
      if (ignore) return
      // 22P02: a badly formed id in the address
      const failed = error && error.code !== '22P02'
      setState({
        expense: data ?? null,
        loading: false,
        loadError: failed
          ? "Couldn't load this expense. Check your connection and try again."
          : data
            ? null
            : 'This expense was not found. It may have been deleted.',
      })
    }

    async function waitForReading() {
      const result = await running
      if (!result) {
        if (!ignore) setReading(false) // nothing was running
        return
      }
      const { data } = await fetchExpense()
      if (ignore) return
      onRead(result, {})
      if (data) setState({ expense: data, loading: false, loadError: null })
      setReading(false)
    }

    load().then(waitForReading)
    return () => {
      ignore = true
    }
  }, [id, fetchExpense, onRead])

  // replaceable: the unsaved typing the admin agreed to replace
  const readAgain = useCallback(
    async (replaceable) => {
      setReading(true)
      const result = await readExpense(id)
      const { data } = await fetchExpense()
      onRead(result, replaceable)
      if (data) setState((s) => ({ ...s, expense: data }))
      setReading(false)
    },
    [id, fetchExpense, onRead],
  )

  const setExpense = useCallback((expense) => setState((s) => ({ ...s, expense })), [])
  return { ...state, setExpense, reading, readAgain }
}
