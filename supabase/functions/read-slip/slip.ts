// Pure helpers for read-slip (no Deno or network code), so Vitest can test them.

export const SLIP_MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
}
export const SLIP_MAX_BYTES = 5 * 1024 * 1024 // same 5 MB limit as the bucket

// Gemini's answer must follow this shape (OpenAPI-style schema).
export const SLIP_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    amount: { type: 'NUMBER', nullable: true },
    date: { type: 'STRING', nullable: true, description: 'YYYY-MM-DD' },
    reference: { type: 'STRING', nullable: true },
    bank: { type: 'STRING', nullable: true },
    recipient_name: { type: 'STRING', nullable: true },
    is_transfer_slip: { type: 'BOOLEAN' },
  },
  required: ['amount', 'date', 'reference', 'bank', 'recipient_name', 'is_transfer_slip'],
}

export const SLIP_PROMPT = `You are reading a Malaysian bank transfer or DuitNow receipt (screenshot or PDF).
Extract these fields:
- amount: the amount transferred, in RM, as a plain number without the currency symbol or thousands separators (e.g. 150.00).
- date: the transfer date. Malaysian receipts usually write dates as DD/MM/YYYY; convert to ISO YYYY-MM-DD.
- reference: the transaction reference / reference number / transaction ID.
- bank: the sending bank or e-wallet name.
- recipient_name: the name of the person or organisation that received the money.
- is_transfer_slip: true only if this is a bank transfer or DuitNow payment receipt.
Return null for anything that is not clearly visible. Never guess.`

// The mime type to send to Gemini: from the download, else from the file ending.
// Returns null if it is not an allowed type.
export function slipMimeType(path: string, blobType?: string | null): string | null {
  const allowed = Object.values(SLIP_MIME_TYPES)
  if (blobType && allowed.includes(blobType)) return blobType
  const ext = path.split('.').pop()?.toLowerCase() ?? ''
  return SLIP_MIME_TYPES[ext] ?? null
}

// Bytes → base64, in chunks so big files don't overflow the call stack.
export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export type SlipFields = {
  amount: number | null
  date: string | null
  reference: string | null
  bank: string | null
  recipient_name: string | null
  is_transfer_slip: boolean
}

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  return text ? text.slice(0, 200) : null
}

function cleanAmount(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  if (value <= 0 || value >= 100_000_000) return null // fits numeric(10,2)
  return Math.round(value * 100) / 100
}

// Only a real calendar date in YYYY-MM-DD (e.g. not 2026-02-31)
function cleanDate(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value ? value : null
}

// Turns Gemini's text answer into safe values for the database.
// Throws if it is not a JSON object with is_transfer_slip as a boolean.
export function parseSlip(text: string): { fields: SlipFields; raw: Record<string, unknown> } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('bad_json')
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('bad_json')
  const obj = raw as Record<string, unknown>
  if (typeof obj.is_transfer_slip !== 'boolean') throw new Error('bad_json')

  return {
    raw: obj,
    fields: {
      amount: cleanAmount(obj.amount),
      date: cleanDate(obj.date),
      reference: cleanText(obj.reference),
      bank: cleanText(obj.bank),
      recipient_name: cleanText(obj.recipient_name),
      is_transfer_slip: obj.is_transfer_slip,
    },
  }
}

// ---------- Which Gemini model, and when to try again ----------

// Used when GEMINI_FALLBACK_MODEL is not set (or is the same as the main model).
// The first one that is not the main model becomes the backup.
export const DEFAULT_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash']

export function pickFallbackModel(model: string, configured?: string | null): string {
  const wanted = configured?.trim()
  if (wanted && wanted !== model) return wanted
  return DEFAULT_FALLBACK_MODELS.find((m) => m !== model) ?? model
}

// The main model gets the first try; the backup gets the rest.
export function modelForAttempt(attempt: number, model: string, fallback: string): string {
  return attempt === 1 ? model : fallback
}

// True for failures that may go away by themselves (Gemini busy, slow or
// unreachable), so a second round later is worth it.
export function isBusyError(reason: string): boolean {
  return ['gemini_timeout', 'gemini_network_error', 'gemini_http_429', 'gemini_http_500', 'gemini_http_503'].includes(reason)
}
