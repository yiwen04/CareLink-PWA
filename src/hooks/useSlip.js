import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const TABLES = { pledge: 'pledges', subscription: 'subscriptions' }
const SLIP_COLUMNS =
  'slip_read_status, slip_amount, slip_date, slip_reference, slip_bank, slip_read_error, slip_read_at, slip_corrected'

const POLL_EVERY_MS = 3000
const POLL_MAX_TRIES = 10 // 10 × 3 s = stop after 30 s

const LOAD_ERROR = "Couldn't load the slip details. Check your connection and try again."

// Admin: the AI slip details of ONE pledge or Kids Hero subscription.
// type: 'pledge' | 'subscription'. id: the row id.
// - While the slip is 'pending', re-checks the row every 3 s for up to 30 s.
// - readAgain(): asks the read-slip Edge Function to read it again
//   (the admin's login goes along automatically, so it is allowed to re-read).
// - save(row): the admin's own correction; marks it slip_corrected.
// Returns { slip, loading, error, reading, timedOut, actionError, readAgain, save, saving, reload }.
export function useSlip(type, id) {
  const table = TABLES[type]
  const [slip, setSlip] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [invoking, setInvoking] = useState(false) // waiting for read-slip
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [timedOut, setTimedOut] = useState(false) // polling gave up after 30 s

  const fetchSlip = useCallback(
    () => supabase.from(table).select(SLIP_COLUMNS).eq('id', id).maybeSingle(),
    [table, id]
  )

  const applyResult = useCallback(({ data, error }) => {
    if (error || !data) setError(LOAD_ERROR)
    else {
      setSlip(data)
      setError(null)
    }
    setLoading(false)
  }, [])

  // First load; ignore the answer if the admin already left
  useEffect(() => {
    let ignore = false
    fetchSlip().then((result) => {
      if (!ignore) applyResult(result)
    })
    return () => {
      ignore = true
    }
  }, [fetchSlip, applyResult])

  const reload = useCallback(async () => applyResult(await fetchSlip()), [fetchSlip, applyResult])

  // Auto-refresh while the slip is being read (max 30 s). The cleanup stops
  // the timer when the status changes, the admin leaves, or a new read starts.
  const polling = slip?.slip_read_status === 'pending' && !timedOut && !invoking
  useEffect(() => {
    if (!polling) return
    let tries = 0
    let ignore = false
    const timer = setInterval(async () => {
      tries += 1
      const result = await fetchSlip()
      if (ignore) return
      applyResult(result)
      if (tries >= POLL_MAX_TRIES) setTimedOut(true)
    }, POLL_EVERY_MS)
    return () => {
      ignore = true
      clearInterval(timer)
    }
  }, [polling, fetchSlip, applyResult])

  const readAgain = useCallback(async () => {
    setInvoking(true)
    setActionError(null)
    const { error: invokeError } = await supabase.functions.invoke('read-slip', { body: { type, id } })
    if (invokeError) setActionError("Couldn't reach the slip reader. Try again in a moment.")
    setTimedOut(false) // if it's still 'pending', poll again for another 30 s
    await reload()
    setInvoking(false)
  }, [type, id, reload])

  // row: { slip_amount, slip_date, slip_reference, slip_bank } (already validated).
  // Saving the admin's values also marks the slip as read ('done').
  // Returns true if it worked.
  const save = useCallback(
    async (row) => {
      setSaving(true)
      setActionError(null)
      const { data, error: saveError } = await supabase
        .from(table)
        .update({ ...row, slip_corrected: true, slip_read_status: 'done', slip_read_error: null })
        .eq('id', id)
        .select(SLIP_COLUMNS)
        .maybeSingle()
      setSaving(false)
      if (saveError || !data) {
        setActionError("Couldn't save. Check your connection or log in again, then try again.")
        return false
      }
      setSlip(data)
      return true
    },
    [table, id]
  )

  return {
    slip,
    loading,
    error,
    reading: polling || invoking,
    timedOut,
    actionError,
    readAgain,
    save,
    saving,
    reload,
  }
}
