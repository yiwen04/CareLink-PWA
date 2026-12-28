// read-slip: reads a donor's transfer receipt with Gemini Vision and saves
// the amount / date / reference / bank on the pledge or subscription row.
//
// POST { type: 'pledge' | 'subscription', id: '<uuid>' }
//   - Admin (logged in, in the admins table): may (re-)read any row.
//   - Anyone else (donor, no account): only rows with slip_read_status
//     'pending', so each slip is read at most once by donors.
//
// Secrets (Supabase dashboard → Edge Functions → Secrets, never in the repo):
//   GEMINI_API_KEY, GEMINI_MODEL, optional GEMINI_FALLBACK_MODEL (used from the
//   second try; slip.ts has a default), optional ALLOWED_ORIGINS
//   (comma-separated).
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided
// automatically by Supabase.
//
// Deploy with --no-verify-jwt: the site uses the new publishable key, which is
// not a JWT. The function checks the caller itself (below).

import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2'
import {
  isBusyError,
  modelForAttempt,
  parseSlip,
  pickFallbackModel,
  SLIP_MAX_BYTES,
  SLIP_PROMPT,
  SLIP_RESPONSE_SCHEMA,
  slipMimeType,
  toBase64,
} from './slip.ts'

// Provided by Supabase: keeps the function running after the answer is sent.
declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void }

const TABLES = { pledge: 'pledges', subscription: 'subscriptions' } as const
type SlipType = keyof typeof TABLES

// Gemini sometimes answers 503 ("overloaded") or hangs with no answer.
// Each attempt gets its own limit, so one hung call can't use up the whole
// budget. Donors never wait for this: they get their answer at once and the
// slip is read in the background, with a second round a minute later if Gemini
// was busy. Only an admin's "Read again" waits (one round).
const GEMINI_TIMEOUT_MS = 50_000 // total, including retries
const GEMINI_ATTEMPT_TIMEOUT_MS = 20_000 // one attempt
const GEMINI_MAX_ATTEMPTS = 3
const RETRY_STATUSES = [429, 500, 503]
// Donor reads only. Supabase stops a function after 150 s (free plan), so both
// rounds and the pause between them must fit in BACKGROUND_BUDGET_MS.
const SECOND_ROUND_DELAY_MS = 50_000
const BACKGROUND_BUDGET_MS = 140_000
// A donor read that started less than this long ago is treated as "in progress",
// so two quick calls for the same row don't both call Gemini.
const DONOR_LOCK_MS = 3 * 60 * 1000
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// ---------- CORS ----------
const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://localhost:4173']
// Browsers send the origin WITHOUT a trailing slash, so drop one if the
// secret has it ("https://x.vercel.app/" would otherwise never match).
const allowedOrigins = [
  ...DEFAULT_ORIGINS,
  ...(Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
]

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? ''
  return {
    'Access-Control-Allow-Origin': allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
  })
}

// ---------- Who is calling? ----------
// Reuses the database's own is_admin() check, run as the caller.
async function callerIsAdmin(req: Request, admin: SupabaseClient): Promise<boolean> {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  if (token.split('.').length !== 3) return false // publishable key / nothing: not a user JWT

  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) return false

  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  })
  const { data: isAdmin, error: rpcError } = await asCaller.rpc('is_admin')
  return !rpcError && isAdmin === true
}

// ---------- Gemini ----------
async function askGemini(base64: string, mimeType: string, budgetMs = GEMINI_TIMEOUT_MS) {
  const apiKey = Deno.env.get('GEMINI_API_KEY')
  const model = Deno.env.get('GEMINI_MODEL')
  if (!apiKey || !model) throw new Error('gemini_not_configured')
  // A second model, used from the second try: the main one may be busy
  const fallbackModel = pickFallbackModel(model, Deno.env.get('GEMINI_FALLBACK_MODEL'))

  const startedAt = Date.now()
  const deadline = startedAt + budgetMs
  // Less "thinking": copying fields from a slip needs little, and it is faster.
  // Some models may not accept this setting, so it is dropped after a 400.
  let lowThinking = true
  const buildBody = () => JSON.stringify({
    contents: [
      {
        role: 'user',
        parts: [{ text: SLIP_PROMPT }, { inline_data: { mime_type: mimeType, data: base64 } }],
      },
    ],
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json',
      responseSchema: SLIP_RESPONSE_SCHEMA,
      ...(lowThinking ? { thinkingConfig: { thinkingLevel: 'low' } } : {}),
    },
  })
  // Last failure seen, reported if every attempt fails
  let lastError = 'gemini_timeout'

  for (let attempt = 1; attempt <= GEMINI_MAX_ATTEMPTS; attempt++) {
    const remaining = deadline - Date.now()
    if (remaining < 2_000) break // not enough time left for a real attempt
    const useModel = modelForAttempt(attempt, model, fallbackModel)
    const attemptStarted = Date.now()

    let res: Response
    try {
      // Key goes in a header, not the URL, so it never shows up in logs.
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(useModel)}:generateContent`,
        {
          method: 'POST',
          signal: AbortSignal.timeout(Math.min(GEMINI_ATTEMPT_TIMEOUT_MS, remaining)),
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: buildBody(),
        },
      )
    } catch (err) {
      const timedOut = err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')
      lastError = timedOut ? 'gemini_timeout' : 'gemini_network_error'
      console.log(
        `read-slip gemini attempt ${attempt}: ${timedOut ? 'no answer' : 'network error'} after ${Date.now() - attemptStarted} ms (${mimeType}${useModel === model ? '' : ', fallback model'})`,
      )
      continue // a hang or dropped connection is "busy" too: try again
    }

    // Status + timing only (no key, no image), to see why reads fail
    console.log(
      `read-slip gemini attempt ${attempt}: HTTP ${res.status} in ${Date.now() - attemptStarted} ms (${mimeType}${useModel === model ? '' : ', fallback model'})`,
    )

    if (res.ok) {
      const answer = await res.json()
      const text = answer?.candidates?.[0]?.content?.parts?.[0]?.text
      if (typeof text !== 'string') throw new Error('gemini_empty_response')
      return parseSlip(text)
    }

    lastError = `gemini_http_${res.status}`
    await res.body?.cancel() // free the connection
    if (res.status === 400 && lowThinking) {
      lowThinking = false // maybe the thinking setting: try once more without it
      continue
    }
    if (res.status === 404 && useModel !== fallbackModel) continue // model retired: use the backup
    if (!RETRY_STATUSES.includes(res.status)) break // e.g. 400 / 403: retrying won't help
    // 429 / 500 / 503 = Gemini busy: wait a moment and try again
    if (attempt < GEMINI_MAX_ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
  }

  console.log(`read-slip gemini gave up after ${Date.now() - startedAt} ms: ${lastError}`)
  throw new Error(lastError)
}

// Short, safe error text for slip_read_error (never the key or the image)
function shortError(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'unknown_error'
  return msg.slice(0, 120)
}

// ---------- Main ----------
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'POST') return json(req, 405, { error: 'method_not_allowed' })

  // 1. Check the input
  let input: { type?: unknown; id?: unknown }
  try {
    input = await req.json()
  } catch {
    return json(req, 400, { error: 'bad_request' })
  }
  const type = input.type as SlipType
  const id = input.id
  if (!(type in TABLES) || typeof id !== 'string' || !UUID_RE.test(id)) {
    return json(req, 400, { error: 'bad_request' })
  }
  const table = TABLES[type]

  // service_role client: bypasses RLS, so every query below is written carefully.
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  // 2. Permission + load the row
  const isAdmin = await callerIsAdmin(req, admin)
  let row: { receipt_path: string | null }

  if (isAdmin) {
    const { data, error } = await admin.from(table).select('receipt_path').eq('id', id).maybeSingle()
    if (error) return json(req, 500, { error: 'load_failed' }) // nothing read yet, row unchanged
    if (!data) return json(req, 404, { error: 'not_found' })
    row = data
  } else {
    // Claim the row in one step: only if it is 'pending' and no read started
    // in the last 3 minutes. slip_read_at marks the attempt.
    const lockBefore = new Date(Date.now() - DONOR_LOCK_MS).toISOString()
    const { data, error } = await admin
      .from(table)
      .update({ slip_read_at: new Date().toISOString() })
      .eq('id', id)
      .eq('slip_read_status', 'pending')
      .or(`slip_read_at.is.null,slip_read_at.lt.${lockBefore}`)
      .select('receipt_path')
      .maybeSingle()
    if (error) {
      // Row is left 'pending' (untouched), so it can be read again later
      console.error(`read-slip ${type} ${id}: claim failed ${error.code ?? ''}`)
      return json(req, 500, { error: 'load_failed' })
    }
    if (!data) return json(req, 409, { error: 'not_pending' })
    row = data
  }

  // Saves the result on the row. A donor read only writes while the row is still
  // 'pending', so it never overwrites what an admin typed or re-read meanwhile.
  const save = async (values: Record<string, unknown>) => {
    let query = admin
      .from(table)
      .update({ ...values, slip_read_at: new Date().toISOString() })
      .eq('id', id)
    if (!isAdmin) query = query.eq('slip_read_status', 'pending')
    const { error } = await query
    return error
  }

  // 3. Read the slip. Every failure from here on is saved on the row.
  const readSlip = async (): Promise<Record<string, unknown>> => {
    const startedAt = Date.now()
    try {
      if (!row.receipt_path) throw new Error('no_receipt')

      const { data: file, error: dlError } = await admin.storage.from('receipts').download(row.receipt_path)
      if (dlError || !file) throw new Error('download_failed')
      if (file.size > SLIP_MAX_BYTES) throw new Error('file_too_large')

      const mimeType = slipMimeType(row.receipt_path, file.type)
      if (!mimeType) throw new Error('unsupported_file_type')

      const base64 = toBase64(new Uint8Array(await file.arrayBuffer()))

      let result: Awaited<ReturnType<typeof askGemini>>
      try {
        result = await askGemini(base64, mimeType)
      } catch (err) {
        if (isAdmin || !isBusyError(shortError(err))) throw err
        // Donor read and Gemini was busy: wait, then one more round
        console.log(`read-slip ${type} ${id}: ${shortError(err)}, second round in ${SECOND_ROUND_DELAY_MS / 1000} s`)
        await new Promise((resolve) => setTimeout(resolve, SECOND_ROUND_DELAY_MS))
        const left = BACKGROUND_BUDGET_MS - (Date.now() - startedAt)
        result = await askGemini(base64, mimeType, Math.min(GEMINI_TIMEOUT_MS, left))
      }
      const { fields, raw } = result

      if (!fields.is_transfer_slip) {
        // Keep what Gemini saw, so an admin can check why it was rejected
        await save({ slip_read_status: 'failed', slip_read_error: 'not_a_transfer_slip', slip_raw: raw })
        return { ok: false, status: 'failed', error: 'not_a_transfer_slip' }
      }

      const saveError = await save({
        slip_amount: fields.amount,
        slip_date: fields.date,
        slip_reference: fields.reference,
        slip_bank: fields.bank,
        slip_raw: raw,
        slip_read_status: 'done',
        slip_read_error: null,
        slip_corrected: false,
      })
      if (saveError) throw new Error('save_failed')

      return {
        ok: true,
        status: 'done',
        amount: fields.amount,
        date: fields.date,
        reference: fields.reference,
        bank: fields.bank,
        recipient_name: fields.recipient_name,
      }
    } catch (err) {
      const reason = shortError(err)
      console.error(`read-slip ${type} ${id}: ${reason}`) // short code only: no key, no image
      await save({ slip_read_status: 'failed', slip_read_error: reason })
      return { ok: false, status: 'failed', error: reason }
    }
  }

  if (isAdmin) return json(req, 200, await readSlip())

  // Donors get { ok: true } straight away and never see the extracted data
  EdgeRuntime.waitUntil(readSlip())
  return json(req, 200, { ok: true })
})
