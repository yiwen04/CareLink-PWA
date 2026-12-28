import { useCallback, useState } from 'react'
import { supabase } from '../lib/supabase'
import { markPaidError } from '../utils/heroMonthList'

// Admin: record a month as paid when there is no receipt to confirm.
// The database fills in the amount and refuses a second payment for the same month.
// Returns { markPaid, saving, error }. markPaid() gives true if it worked.
export function useMarkHeroPaid(subscriptionId, period) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const markPaid = useCallback(async () => {
    setSaving(true)
    setError(null)
    const { error: failed } = await supabase
      .from('hero_payments')
      .insert({ subscription_id: subscriptionId, period, status: 'paid', source: 'admin' })
    setSaving(false)
    if (failed) setError(markPaidError(failed.code))
    return !failed
  }, [subscriptionId, period])

  return { markPaid, saving, error }
}
