import { useCallback, useState } from 'react'
import { supabase } from '../lib/supabase'
import { markPaidError } from '../utils/heroMonthList'

// Admin: record a month as paid when there is no receipt to confirm.
// The database fills in the amount and refuses a second payment for the same month.
// Returns { markPaid, saving, error }. markPaid() gives the new payment's id, or null if it failed.
export function useMarkHeroPaid(subscriptionId, period) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const markPaid = useCallback(async () => {
    setSaving(true)
    setError(null)
    const { data, error: failed } = await supabase
      .from('hero_payments')
      .insert({ subscription_id: subscriptionId, period, status: 'paid', source: 'admin' })
      .select('id')
      .single()
    setSaving(false)
    if (failed) setError(markPaidError(failed.code))
    return data?.id ?? null
  }, [subscriptionId, period])

  return { markPaid, saving, error }
}
