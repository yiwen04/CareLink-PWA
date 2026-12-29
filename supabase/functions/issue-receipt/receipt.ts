// Pure helpers for issue-receipt (no Deno, network or pdf-lib code),
// so Vitest can test them.

// 'hero_payment' = one monthly Kids Heroes gift after the sign-up month (US10)
export type SourceType = 'pledge' | 'subscription' | 'hero_payment'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const RECEIPT_NO_RE = /^CL-(\d{4})-(\d{6,})$/
const DESCRIPTION_MAX = 300 // same limit as donation_receipts.description

// ---------- Input ----------
export type ReceiptInput = { source_type: SourceType; id: string; resend: boolean }

export function parseInput(body: unknown): ReceiptInput | null {
  if (!body || typeof body !== 'object') return null
  const { source_type, id, resend } = body as Record<string, unknown>
  if (source_type !== 'pledge' && source_type !== 'subscription' && source_type !== 'hero_payment') return null
  if (typeof id !== 'string' || !UUID_RE.test(id)) return null
  if (resend !== undefined && typeof resend !== 'boolean') return null
  return { source_type, id, resend: resend === true }
}

// ---------- Receipt number ----------
// next_receipt_no() returns only the text, e.g. CL-2026-000123
export function parseReceiptNo(value: unknown): { year: number; seq: number } | null {
  if (typeof value !== 'string') return null
  const match = RECEIPT_NO_RE.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const seq = Number(match[2])
  if (!Number.isSafeInteger(seq) || seq < 1) return null
  return { year, seq }
}

export function receiptPdfPath(year: number, receiptNo: string): string {
  return `${year}/${receiptNo}.pdf`
}

// ---------- Eligibility, amount, description ----------
export const ELIGIBLE: Record<SourceType, readonly string[]> = {
  pledge: ['confirmed', 'redirected'],
  subscription: ['active'],
  hero_payment: ['paid'],
}

// kind: for a monthly gift its hero_payments.source, for a pledge its pledge_type.
// - The sign-up month already has the e-receipt made at activation, so never a second.
// - Goods (US13) never get one: a receipt states ringgit and no money was received.
export function isEligible(type: SourceType, status: string, kind?: string): boolean {
  if (type === 'hero_payment' && kind === 'signup') return false
  if (type === 'pledge' && kind !== 'money') return false
  return ELIGIBLE[type].includes(status)
}

export function notEligibleMessage(type: SourceType, status: string, kind?: string): string {
  if (type === 'pledge' && kind === 'item') {
    return 'Donated items do not get an e-receipt, because no money was received.'
  }
  if (type === 'hero_payment') {
    return status === 'paid'
      ? 'The sign-up month already has the receipt made when this Kids Hero was activated.'
      : `Receipts are only issued for paid monthly gifts (this one is ${status}).`
  }
  return type === 'pledge'
    ? `Receipts are only issued for confirmed or redirected pledges (this pledge is ${status}).`
    : `Receipts are only issued for active Kids Heroes subscriptions (this one is ${status}).`
}

function toCents(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return null
  return Math.round(n * 100)
}

// Amount in ringgit, worked out in cents so 3 x 19.90 is exactly 59.70.
// slip_amount wins; otherwise qty x unit_price; otherwise null (unknown).
export function pledgeAmount(p: { qty: unknown; slip_amount: unknown; unit_price: unknown }): number | null {
  const slip = toCents(p.slip_amount)
  if (slip !== null) return slip / 100
  const price = toCents(p.unit_price)
  const qty = Number(p.qty)
  if (price === null || !Number.isInteger(qty) || qty < 1) return null
  return (price * qty) / 100
}

export function subscriptionAmount(amount: unknown): number | null {
  const cents = toCents(amount)
  return cents === null ? null : cents / 100
}

function clip(text: string): string {
  return text.length > DESCRIPTION_MAX ? `${text.slice(0, DESCRIPTION_MAX - 1)}…` : text
}

export function pledgeDescription(status: string, qty: number, itemName: string): string {
  const name = itemName.trim() || 'wishlist item'
  return clip(
    status === 'redirected'
      ? `General Fund (redirected pledge for ${name})`
      : `Pledge: ${qty} x ${name}`,
  )
}

export function subscriptionDescription(tierName: string | null | undefined): string {
  const tier = tierName?.trim()
  return clip(tier ? `Kids Heroes monthly – ${tier}` : 'Kids Heroes monthly')
}

const LONG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// period: hero_payments.period, "2027-01-01". Read from the text, never through
// a Date, so the time zone cannot change the month.
export function heroPaymentDescription(period: string): string {
  const match = /^(\d{4})-(\d{2})-01$/.exec(period)
  const month = match && LONG_MONTHS[Number(match[2]) - 1]
  if (!month) throw new Error('bad_period') // never issue a receipt without its month
  return `Kids Heroes monthly gift, ${month} ${match[1]}`
}

// ---------- Formatting ----------
// 1234 -> "RM 1,234.00" (no locale APIs, so it is the same everywhere)
export function formatRM(amount: number): string {
  const cents = Math.round(amount * 100)
  const ringgit = Math.floor(cents / 100)
  const sen = String(cents % 100).padStart(2, '0')
  return `RM ${String(ringgit).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${sen}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// ISO timestamp -> "6 Dec 2026" in Malaysian time
export function formatReceiptDate(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date(iso))
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return `${get('day')} ${MONTHS[get('month') - 1]} ${get('year')}`
}

// ---------- Text safety ----------
// pdf-lib's standard fonts only know the WinAnsi character set. Any other
// character (e.g. Chinese or Tamil letters, emoji) would crash the PDF,
// so it is replaced with "?". The database keeps the original text.
const WIN_ANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ')

export function toWinAnsi(text: string): string {
  let out = ''
  for (const ch of text.replace(/[\r\n\t]+/g, ' ')) {
    const code = ch.codePointAt(0) ?? 0
    const ok = (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || WIN_ANSI_EXTRA.has(ch)
    out += ok ? ch : '?'
  }
  return out
}

// Split text into lines that fit maxWidth. measure() gives a line's width.
// A single word longer than the line is cut into pieces.
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (let word of words) {
    while (measure(word) > maxWidth && word.length > 1) {
      let cut = word.length - 1
      while (cut > 1 && measure(word.slice(0, cut)) > maxWidth) cut--
      if (line) {
        lines.push(line)
        line = ''
      }
      lines.push(word.slice(0, cut))
      word = word.slice(cut)
    }
    const next = line ? `${line} ${word}` : word
    if (measure(next) <= maxWidth) {
      line = next
    } else {
      if (line) lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines.length ? lines : ['']
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// ---------- Links ----------
export const DEFAULT_SITE_URL = 'https://carelink-pwa.vercel.app'

// "View my donation history" link for the receipt email: <site>/my-donations.
// No email in the link (PDPA): the donor types it on the login page.
// siteUrl: the PUBLIC_SITE_URL secret (may be empty or end with "/").
// Not HTML-escaped: escape it where used.
export function donationHistoryUrl(siteUrl: string | undefined): string {
  const base = (siteUrl ?? '').trim().replace(/\/+$/, '') || DEFAULT_SITE_URL
  return `${base}/my-donations`
}

// Short, safe error text for email_error (no key, no donor details)
export function shortError(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'unknown_error'
  return msg.slice(0, 120)
}
