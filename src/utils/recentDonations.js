// Pure helpers for the admin "Recent" tab: approved pledges and Kids Heroes,
// newest first, with their e-receipt status.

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
