// Which Kids Hero state is this donor in? One rule, used by the Kids Heroes page
// and the Kids Hero box on My donations.
import { getEarnedBadges } from './heroBadges'

// Oldest start first; a missing date goes last
function startMs(sub) {
  const ms = Date.parse(sub.started_at)
  return Number.isNaN(ms) ? Infinity : ms
}

// subs: the donor's subscriptions, newest first ({ id, status, amount, started_at }).
// Returns { state, hero, monthlyAmount, earned }:
//   state          'active' (beats pending), 'pending' or 'none' (failed counts as none)
//   hero           the subscription to show and link to, or null
//   monthlyAmount  total of the active ones (0 when none is active)
//   earned         badge slugs to show in colour
export function heroState(subs, now = new Date()) {
  const active = (subs ?? []).filter((s) => s.status === 'active')
  if (active.length > 0) {
    // The one that started first always has the highest badge
    const hero = active.reduce((best, s) => (startMs(s) < startMs(best) ? s : best))
    // Add up in cents, so 12.10 + 12.20 doesn't become 24.299999
    const cents = active.reduce((sum, s) => sum + Math.round(Number(s.amount) * 100), 0)
    return { state: 'active', hero, monthlyAmount: cents / 100, earned: getEarnedBadges(hero, now) }
  }

  const pending = (subs ?? []).find((s) => s.status === 'pending')
  return { state: pending ? 'pending' : 'none', hero: pending ?? null, monthlyAmount: 0, earned: [] }
}
