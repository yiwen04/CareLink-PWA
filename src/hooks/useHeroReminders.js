import { useCallback, useState } from 'react'
import { supabase } from '../lib/supabase'

// Turn a hero's monthly reminder emails on or off.
// initial: reminders_enabled from get_hero_status.
// The switch changes only after the database has saved it.
// Returns { enabled, saving, error, toggle }.
export function useHeroReminders(heroId, initial) {
  const [enabled, setEnabled] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const toggle = useCallback(async () => {
    setSaving(true)
    setError(null)
    const { data: saved, error: failed } = await supabase.rpc('set_hero_reminders', {
      p_sub_id: heroId,
      p_enabled: !enabled,
    })
    setSaving(false)
    // saved is false when the id doesn't exist (any more)
    if (failed || saved !== true) setError("Couldn't save this. Check your connection and try again.")
    else setEnabled(!enabled)
  }, [heroId, enabled])

  return { enabled, saving, error, toggle }
}
