// Pure helpers for the donor's "My donations" page (US07).
// The rows come from the get_my_donations() database function:
// { kind: 'pledge' | 'subscription', id, title, qty, amount, status,
//   created_at, started_at, receipt_no, receipt_pdf_path }
import { getHeroBadges } from './heroBadges'

// Chip text and colour for each status. tone matches the pill colours
// already used on PledgeStatus / HeroStatus.
const CHIPS = {
  pledge: {
    pending: { label: 'Waiting for verification', tone: 'pending' },
    confirmed: { label: 'Confirmed', tone: 'good' },
    rejected: { label: 'Not received', tone: 'bad' },
    redirected: { label: 'Moved to General Fund', tone: 'info' },
  },
  subscription: {
    pending: { label: 'Waiting for verification', tone: 'pending' },
    active: { label: 'Active', tone: 'good' },
    failed: { label: 'Not received', tone: 'bad' },
  },
}

// { label, tone } for a row's status chip. Unknown status → show it as pending.
export function statusChip(kind, status) {
  return CHIPS[kind]?.[status] ?? CHIPS.pledge.pending
}

// "2 × Rice 10kg" for pledges, the tier name for Kids Heroes
export function donationTitle(row) {
  if (row.kind === 'pledge') return `${row.qty ?? 1} × ${row.title}`
  return row.title
}

// What to show about the e-receipt:
//   'download' → a receipt PDF exists
//   'soon'     → confirmed / active, but the receipt isn't made yet
//   'none'     → nothing (pending, rejected, failed…)
// Redirected pledges also get a receipt (US04) once it exists, but no "soon" text.
export function receiptState(row) {
  if (row.receipt_pdf_path) return 'download'
  if (row.status === 'confirmed' || row.status === 'active') return 'soon'
  return 'none'
}

// Split the list into the two page sections, keeping the order (newest first).
export function splitDonations(rows) {
  const pledges = []
  const heroes = []
  for (const row of rows ?? []) {
    if (row.kind === 'pledge') pledges.push(row)
    else if (row.kind === 'subscription') heroes.push(row)
  }
  return { pledges, heroes }
}

// Badge order, lowest to highest
const RANK = ['kids-hero', 'bronze', 'silver', 'gold']

function badgeRank(badges) {
  return Math.max(-1, ...badges.map((slug) => RANK.indexOf(slug)))
}

// The HeroBadge slugs to show at the top of the page: those of the ACTIVE
// subscription that gives the highest badge. [] when none is active.
export function bestHeroBadges(rows, now = new Date()) {
  let best = []
  for (const row of rows ?? []) {
    if (row.kind !== 'subscription' || row.status !== 'active') continue
    const badges = getHeroBadges(row, now)
    if (badgeRank(badges) > badgeRank(best)) best = badges
  }
  return best
}
