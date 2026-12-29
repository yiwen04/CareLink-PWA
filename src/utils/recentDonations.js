// Pure helpers for the admin "Recent" tab: approved pledges and Kids Heroes,
// newest first, with their e-receipt status.
import { isItemPledge } from './delivery'

// Supabase embeds a one-to-one relation as an object, but older setups may
// send an array. Returns the receipt object or null.
export function receiptOf(row) {
  const r = row?.donation_receipts
  if (Array.isArray(r)) return r[0] ?? null
  return r ?? null
}

// 'sent' | 'failed' | 'pending' | 'none' (no receipt yet)
export function receiptChipKind(receipt) {
  if (!receipt) return 'none'
  if (receipt.email_status === 'sent' || receipt.email_status === 'failed') return receipt.email_status
  return 'pending'
}

// The date a row is sorted by and shows: Kids Heroes by the day they became
// active, pledges by the day they were submitted (pledges store no approval date).
export function recentDate(row) {
  if (row.kind === 'hero') return row.started_at ?? row.created_at
  return row.created_at
}

// Join pledges and heroes into one list, newest first, at most `limit` rows.
// Each row gets kind: 'pledge' | 'hero' and key: unique across both tables.
export function mergeRecent(pledges, heroes, limit = 30) {
  const rows = [
    ...(pledges ?? []).map((p) => ({ ...p, kind: 'pledge', key: `pledge-${p.id}` })),
    ...(heroes ?? []).map((h) => ({ ...h, kind: 'hero', key: `hero-${h.id}` })),
  ]
  rows.sort((a, b) => new Date(recentDate(b)) - new Date(recentDate(a)))
  return rows.slice(0, limit)
}

const STATUS_LABELS = { confirmed: 'Confirmed', redirected: 'General Fund', active: 'Active' }

// The words shown for an approved row's status. Unknown → shown as it is.
// A confirmed item offer is an item that arrived (US13).
export function recentStatusLabel(row) {
  if (isItemPledge(row) && row.status === 'confirmed') return 'Received'
  return STATUS_LABELS[row.status] ?? row.status
}

// Link props for a row's detail page. state.back: where its "Back" link returns to.
export function recentLink(row) {
  return {
    to: row.kind === 'hero' ? `/admin/heroes/${row.id}` : `/admin/donations/${row.id}`,
    state: { back: '/admin/donations?tab=recent' },
  }
}
