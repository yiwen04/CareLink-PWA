// Pure helpers for the donor's "My donations" page (US07).
// The rows come from the get_my_donations() database function:
// { kind: 'pledge' | 'subscription' | 'hero_payment', id, title, qty, amount, status,
//   created_at, started_at, receipt_no, receipt_pdf_path,
//   pledge_type, delivery_method, expected_date }  (the last three: pledges only)
import { isItemPledge } from './delivery'
import { getHeroBadges } from './heroBadges'

// Chip text and colour for each status. tone matches the pill colours
// already used on HeroStatus.
const CHIPS = {
  pledge: {
    pending: { label: 'Waiting for verification', tone: 'pending' },
    confirmed: { label: 'Confirmed', tone: 'good' },
    rejected: { label: 'Not received', tone: 'bad' },
    redirected: { label: 'Moved to General Fund', tone: 'info' },
  },
  // A pledge where the donor sends the item itself (US13)
  item: {
    pending: { label: 'Waiting for item', tone: 'pending' },
    confirmed: { label: 'Received', tone: 'good' },
    rejected: { label: 'Not received', tone: 'bad' },
  },
  subscription: {
    pending: { label: 'Waiting for verification', tone: 'pending' },
    active: { label: 'Active', tone: 'good' },
    failed: { label: 'Not received', tone: 'bad' },
  },
  // One monthly gift (US10)
  hero_payment: {
    pending: { label: 'Waiting for verification', tone: 'pending' },
    paid: { label: 'Paid', tone: 'good' },
    rejected: { label: 'Not matched', tone: 'bad' },
  },
}

// { label, tone } for a row's status chip. Unknown status → show it as pending.
export function statusChip(row) {
  const kind = isItemPledge(row) ? 'item' : row.kind
  return CHIPS[kind]?.[row.status] ?? CHIPS.pledge.pending
}

// "2 × Rice 10kg" for pledges, the tier name or "Kids Heroes – January 2027" for Kids Heroes
export function donationTitle(row) {
  if (row.kind === 'pledge') return `${row.qty ?? 1} × ${row.title}`
  return row.title
}

// What to show about the e-receipt:
//   'download' → a receipt PDF exists
//   'soon'     → confirmed / active / paid, but the receipt isn't made yet
//   'none'     → nothing (pending, rejected, failed…, and always for goods)
// Redirected pledges also get a receipt (US04) once it exists, but no "soon" text.
export function receiptState(row) {
  if (isItemPledge(row)) return 'none'
  if (row.receipt_pdf_path) return 'download'
  if (['confirmed', 'active', 'paid'].includes(row.status)) return 'soon'
  return 'none'
}

// Split the list into the page sections, keeping the order (newest first).
//   pledges    wishlist pledges
//   heroes     Kids Heroes subscriptions only (for heroState and the badges)
//   heroGifts  subscriptions AND their monthly gifts (for the Kids Heroes lists)
export function splitDonations(rows) {
  const pledges = []
  const heroes = []
  const heroGifts = []
  for (const row of rows ?? []) {
    if (row.kind === 'pledge') pledges.push(row)
    if (row.kind === 'subscription') heroes.push(row)
    if (row.kind === 'subscription' || row.kind === 'hero_payment') heroGifts.push(row)
  }
  return { pledges, heroes, heroGifts }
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
