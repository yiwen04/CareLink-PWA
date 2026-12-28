// Kids Hero badges: which ones a donor has, and the text for each.
// Images live in public/badges/carelink-badge-{slug}-{256|512}.png.
import { addMonths, KL_OFFSET_MS } from './heroDates'

export const BADGES = {
  pending: { name: 'Status Pending', caption: 'Verification' },
  'kids-hero': { name: 'Kids Hero', caption: 'Basic Member' },
  bronze: { name: 'Bronze Supporter', caption: '3 months', minMonths: 3 },
  silver: { name: 'Silver Guardian', caption: '9 months', minMonths: 9 },
  gold: { name: 'Gold Ambassador', caption: '12 months', minMonths: 12 },
}

// The three "time" badges, lowest to highest
const SEASON_SLUGS = ['bronze', 'silver', 'gold']

// Whole months completed since startedAtIso, counted in Malaysia time.
// If the start day doesn't exist in a
// month (e.g. the 31st), that month completes on its last day.
// Before the start (or an unreadable date) → 0.
export function monthsSince(startedAtIso, now = new Date()) {
  const startMs = Date.parse(startedAtIso)
  if (Number.isNaN(startMs)) return 0
  const start = new Date(startMs + KL_OFFSET_MS) // UTC fields now hold the KL clock
  const day = start.getUTCDate()
  let months = 0
  while (months < 1200) {
    const next = new Date(addMonths(start, months + 1, day).getTime() - KL_OFFSET_MS)
    if (next > now) break
    months += 1
  }
  return months
}

// is_inactive (from the database): missed the last 2 finished months, so the
// badges are hidden until the next gift is confirmed. started_at is kept.

// Badges to show for a subscription row ({ status, started_at, is_inactive }), best last:
//   pending → ['pending']
//   active  → ['kids-hero'] + the highest of bronze / silver / gold earned
//   inactive, failed or anything else → []
export function getHeroBadges({ status, started_at, is_inactive }, now = new Date()) {
  if (status === 'pending') return ['pending']
  if (status !== 'active' || is_inactive === true) return []

  const badges = ['kids-hero']
  if (started_at) {
    const months = monthsSince(started_at, now)
    const earned = SEASON_SLUGS.filter((slug) => months >= BADGES[slug].minMonths)
    if (earned.length > 0) badges.push(earned[earned.length - 1])
  }
  return badges
}

// Every badge earned so far, for the row of four (earned in colour, the rest grey).
// Unlike getHeroBadges, a Gold hero also keeps Bronze and Silver here.
export function getEarnedBadges({ status, started_at, is_inactive }, now = new Date()) {
  if (status !== 'active' || is_inactive === true) return []
  const months = started_at ? monthsSince(started_at, now) : 0
  return ['kids-hero', ...SEASON_SLUGS.filter((slug) => months >= BADGES[slug].minMonths)]
}

// Image path. size: 256 or 512
export function badgeSrc(slug, size = 256) {
  return `/badges/carelink-badge-${slug}-${size}.png`
}
