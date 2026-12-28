import { useState } from 'react'
import { useSession } from './useSession'
import { useMyDonations } from './useMyDonations'
import { useHeroStatus } from './useHeroStatus'
import { getHeroId } from '../utils/heroStorage'
import { heroState } from '../utils/heroState'
import { splitDonations } from '../utils/myDonations'

// This visitor's Kids Hero state, for the Kids Heroes page.
//   Logged in:     from their account. The id saved on this device is ignored
//                  (it may belong to someone else), unless the account can't be loaded.
//   Not logged in: from the id saved on this device, if any.
// state: 'active', 'pending', 'inactive' (ex-hero) or 'none'.
// Returns { loading, loggedIn, state, hero, monthlyAmount, earned } (see heroState).
export function useMyHeroState() {
  const session = useSession() // undefined = not known yet
  const [deviceId] = useState(getHeroId)
  const device = useHeroStatus(deviceId)
  const account = useMyDonations(session?.user.id ?? null)

  const loggedIn = !!session
  const useAccount = loggedIn && !account.error

  const loading = session === undefined || (useAccount ? account.loading : device.loading)
  const subs = useAccount
    ? splitDonations(account.rows).heroes
    : device.hero
      ? [{ ...device.hero, id: deviceId }]
      : []

  return { loading, loggedIn, ...heroState(subs) }
}
