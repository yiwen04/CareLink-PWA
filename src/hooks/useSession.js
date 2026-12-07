import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Who is logged in, for donor pages. No admin check (that is useAuth's job).
// Returns the session: undefined = not known yet, null = nobody, object = logged in.
export function useSession() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    // Supabase fires INITIAL_SESSION right away with the saved session (or null),
    // then again on every login, logout and token refresh.
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return session
}
