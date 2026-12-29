// issue-receipt: creates the official e-receipt for a confirmed donation,
// stores the PDF in the private 'e-receipts' bucket and emails it to the
// donor through Brevo.
//
// POST { source_type: 'pledge' | 'subscription' | 'hero_payment', id: '<uuid>', resend?: boolean }
//   A pledge of goods (pledge_type 'item', US13) is always refused: not_eligible.
//   hero_payment = one paid monthly Kids Heroes gift (US10), never the sign-up month.
//   Admins only (logged in, in the admins table). 401 without a valid login,
//   403 for a logged-in non-admin.
//   - One receipt per donation: calling again reuses the same receipt number
//     and stored PDF.
//   - Already emailed and resend is not true: returns the receipt, no email.
//   - resend true, or the last email failed: emails the stored PDF again.
// Response: { receipt_no, email_status, email_error, pdf_path }
//
// Secrets (Supabase dashboard → Edge Functions → Secrets, never in the repo):
//   BREVO_API_KEY, RECEIPT_FROM_EMAIL, RECEIPT_FROM_NAME,
//   optional ALLOWED_ORIGINS (comma-separated),
//   optional PUBLIC_SITE_URL (for the "View my donation history" link;
//   defaults to https://carelink-pwa.vercel.app).
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided
// automatically by Supabase.
//
// Deploy with --no-verify-jwt (same as read-slip): the function checks the
// caller's login itself, below.
//
// Logs contain only codes, ids and receipt numbers: never donor names,
// emails or the API key.

import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2'
import { encodeBase64 } from 'jsr:@std/encoding@1/base64'
import { buildReceiptPdf } from './pdf.ts'
import {
  donationHistoryUrl,
  escapeHtml,
  formatRM,
  heroPaymentDescription,
  isEligible,
  notEligibleMessage,
  parseInput,
  parseReceiptNo,
  pledgeAmount,
  pledgeDescription,
  receiptPdfPath,
  shortError,
  type SourceType,
  subscriptionAmount,
  subscriptionDescription,
} from './receipt.ts'

const BUCKET = 'e-receipts'
const BREVO_URL = 'https://api.brevo.com/v3/smtp/email'
const BREVO_TIMEOUT_MS = 15_000
// Another call for the same donation that started less than this long ago is
// treated as "still working", so a double click does not email twice.
const IN_PROGRESS_MS = 2 * 60 * 1000
const RECEIPT_COLUMNS =
  'id, receipt_no, receipt_year, receipt_seq, donor_name, donor_email, amount, description, issued_at, pdf_path, email_status, email_error, sent_count, created_at'

type ReceiptRow = {
  id: string
  receipt_no: string
  receipt_year: number
  receipt_seq: number
  donor_name: string
  donor_email: string
  amount: number | string
  description: string
  issued_at: string
  pdf_path: string | null
  email_status: 'pending' | 'sent' | 'failed'
  email_error: string | null
  sent_count: number
  created_at: string
}

type Donation = {
  status: string
  kind?: string // monthly gift: 'signup', 'donor' or 'admin'. Pledge: 'money' or 'item'
  donorName: string
  donorEmail: string
  slipReference: string | null
  amount: number | null // null = unknown
  description: string
}

// ---------- CORS (same as read-slip) ----------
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
// 'no_login' -> 401, 'not_admin' -> 403, 'check_failed' -> 500
async function checkCaller(req: Request): Promise<'admin' | 'no_login' | 'not_admin' | 'check_failed'> {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? ''
  if (token.split('.').length !== 3) return 'no_login' // nothing, or the publishable key: not a user JWT

  // Client acting AS the caller, so is_admin() sees their auth.uid()
  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  })
  const { data: userData, error: userError } = await asCaller.auth.getUser(token)
  if (userError || !userData.user) return 'no_login' // expired or fake token

  const { data: isAdmin, error: rpcError } = await asCaller.rpc('is_admin')
  if (rpcError) return 'check_failed'
  return isAdmin === true ? 'admin' : 'not_admin'
}

// The donation_receipts column that points at each kind of donation
const ID_COLUMN: Record<SourceType, string> = {
  pledge: 'pledge_id',
  subscription: 'subscription_id',
  hero_payment: 'hero_payment_id',
}

// ---------- Load the donation ----------
async function loadDonation(db: SupabaseClient, type: SourceType, id: string) {
  if (type === 'pledge') {
    const { data, error } = await db
      .from('pledges')
      .select('status, pledge_type, qty, slip_amount, slip_reference, donor_name, donor_email, wishlist_items(name, unit_price)')
      .eq('id', id)
      .maybeSingle()
    if (error) throw new Error('load_failed')
    if (!data) return null
    const item = (Array.isArray(data.wishlist_items) ? data.wishlist_items[0] : data.wishlist_items) as
      | { name: string; unit_price: number | null }
      | null
    return {
      status: data.status,
      kind: data.pledge_type,
      donorName: data.donor_name,
      donorEmail: data.donor_email,
      slipReference: data.slip_reference,
      amount: pledgeAmount({ qty: data.qty, slip_amount: data.slip_amount, unit_price: item?.unit_price }),
      description: pledgeDescription(data.status, data.qty, item?.name ?? ''),
    } satisfies Donation
  }

  if (type === 'hero_payment') {
    const { data, error } = await db
      .from('hero_payments')
      .select('status, source, period, amount, subscriptions(donor_name, donor_email)')
      .eq('id', id)
      .maybeSingle()
    if (error) throw new Error('load_failed')
    if (!data) return null
    const hero = (Array.isArray(data.subscriptions) ? data.subscriptions[0] : data.subscriptions) as
      | { donor_name: string; donor_email: string }
      | null
    if (!hero) throw new Error('load_failed')
    return {
      status: data.status,
      kind: data.source,
      donorName: hero.donor_name,
      donorEmail: hero.donor_email,
      slipReference: null, // monthly receipts are checked by eye, so no reference is read
      amount: subscriptionAmount(data.amount),
      description: heroPaymentDescription(data.period),
    } satisfies Donation
  }

  const { data, error } = await db
    .from('subscriptions')
    .select('status, amount, slip_reference, donor_name, donor_email, subscription_tiers(name)')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error('load_failed')
  if (!data) return null
  const tier = (Array.isArray(data.subscription_tiers) ? data.subscription_tiers[0] : data.subscription_tiers) as
    | { name: string }
    | null
  return {
    status: data.status,
    donorName: data.donor_name,
    donorEmail: data.donor_email,
    slipReference: data.slip_reference,
    amount: subscriptionAmount(data.amount),
    description: subscriptionDescription(tier?.name),
  } satisfies Donation
}

async function findReceipt(db: SupabaseClient, type: SourceType, id: string): Promise<ReceiptRow | null> {
  const { data, error } = await db
    .from('donation_receipts')
    .select(RECEIPT_COLUMNS)
    .eq(ID_COLUMN[type], id)
    .maybeSingle()
  if (error) throw new Error('receipt_load_failed')
  return data as ReceiptRow | null
}

// New receipt row. If another call for the same donation won the race,
// returns that call's row instead (created: false).
async function createReceipt(
  db: SupabaseClient,
  type: SourceType,
  id: string,
  donation: Donation & { amount: number },
): Promise<{ row: ReceiptRow; created: boolean }> {
  const { data: receiptNo, error: noError } = await db.rpc('next_receipt_no')
  const parsed = parseReceiptNo(receiptNo)
  if (noError || !parsed) throw new Error('receipt_no_failed')

  const { data, error } = await db
    .from('donation_receipts')
    .insert({
      receipt_no: receiptNo,
      receipt_year: parsed.year,
      receipt_seq: parsed.seq,
      source_type: type,
      [ID_COLUMN[type]]: id, // the other two stay null
      donor_name: donation.donorName,
      donor_email: donation.donorEmail,
      amount: donation.amount,
      description: donation.description,
    })
    .select(RECEIPT_COLUMNS)
    .single()

  if (!error) return { row: data as ReceiptRow, created: true }
  if (error.code === '23505') {
    // Unique conflict: this donation already got a receipt a moment ago.
    // Our number is simply skipped (a gap), never reused.
    const existing = await findReceipt(db, type, id)
    if (existing) return { row: existing, created: false }
  }
  throw new Error('receipt_insert_failed')
}

// Returns the receipt's PDF bytes: the stored file, or (if it was never
// stored, e.g. an earlier call failed half-way) builds and stores it now.
async function getOrCreatePdf(db: SupabaseClient, row: ReceiptRow, slipReference: string | null) {
  if (row.pdf_path) {
    const { data: file, error } = await db.storage.from(BUCKET).download(row.pdf_path)
    if (!error && file) return { bytes: new Uint8Array(await file.arrayBuffer()), pdfPath: row.pdf_path }
    console.error(`issue-receipt ${row.receipt_no}: stored pdf download failed, rebuilding`)
  }

  const bytes = await buildReceiptPdf({
    receiptNo: row.receipt_no,
    issuedAt: row.issued_at,
    donorName: row.donor_name,
    description: row.description,
    amount: Number(row.amount),
    slipReference,
  })
  const pdfPath = receiptPdfPath(row.receipt_year, row.receipt_no)
  const { error: upError } = await db.storage
    .from(BUCKET)
    .upload(pdfPath, bytes, { contentType: 'application/pdf', upsert: false })
  // "Already exists" is fine: an earlier call uploaded it but did not save the path
  const alreadyThere = upError && /exists|duplicate/i.test(upError.message)
  if (upError && !alreadyThere) throw new Error('pdf_upload_failed')

  if (row.pdf_path !== pdfPath) {
    const { error } = await db.from('donation_receipts').update({ pdf_path: pdfPath }).eq('id', row.id)
    if (error) throw new Error('pdf_path_save_failed')
  }
  return { bytes, pdfPath }
}

// ---------- Email (Brevo HTTPS API; SMTP ports are blocked in Edge Functions) ----------
async function sendEmail(row: ReceiptRow, pdf: Uint8Array): Promise<void> {
  const apiKey = Deno.env.get('BREVO_API_KEY')
  const fromEmail = Deno.env.get('RECEIPT_FROM_EMAIL')
  const fromName = Deno.env.get('RECEIPT_FROM_NAME')
  if (!apiKey || !fromEmail || !fromName) throw new Error('email_not_configured')

  const name = escapeHtml(row.donor_name)
  const receiptNo = escapeHtml(row.receipt_no)
  // Link to the donor's history page (US07). No email in the URL (PDPA).
  const historyUrl = escapeHtml(donationHistoryUrl(Deno.env.get('PUBLIC_SITE_URL')))
  const html = `<!DOCTYPE html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#1B1B33;line-height:1.5">
<p>Dear ${name},</p>
<p>Thank you for your donation of <strong>${escapeHtml(formatRM(Number(row.amount)))}</strong>.
Your official receipt <strong>${receiptNo}</strong> is attached as a PDF.</p>
<p>Your support makes a real difference to our children.</p>
<p><a href="${historyUrl}" style="color:#36368C;font-weight:bold">View my donation history</a><br>
<span style="color:#54546E;font-size:13px">Log in with a 6-digit code sent to this email to see all your donations and receipts.</span></p>
<p>Warm regards,<br>${escapeHtml(fromName)}</p>
</body></html>`

  let res: Response
  try {
    res = await fetch(BREVO_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'api-key': apiKey },
      body: JSON.stringify({
        sender: { name: fromName, email: fromEmail },
        to: [{ email: row.donor_email, name: row.donor_name }],
        subject: `Your CareLink donation receipt ${row.receipt_no}`,
        htmlContent: html,
        attachment: [{ name: `${row.receipt_no}.pdf`, content: encodeBase64(pdf) }],
      }),
    })
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new Error('email_timeout')
    }
    throw new Error('email_network_error')
  }

  if (!res.ok) {
    // Brevo's error "code" (e.g. unauthorized, invalid_parameter) only:
    // its "message" can repeat the donor's address.
    let code = ''
    try {
      const body = await res.json()
      if (typeof body?.code === 'string') code = `_${body.code.replace(/[^a-z_]/gi, '').slice(0, 40)}`
    } catch {
      // no JSON body: status alone is enough
    }
    throw new Error(`email_http_${res.status}${code}`)
  }
}

function isRecent(iso: string): boolean {
  return Date.now() - new Date(iso).getTime() < IN_PROGRESS_MS
}

// ---------- Main ----------
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'POST') return json(req, 405, { error: 'method_not_allowed' })

  // 1. Admins only
  const caller = await checkCaller(req)
  if (caller === 'no_login') return json(req, 401, { error: 'unauthorized' })
  if (caller === 'not_admin') return json(req, 403, { error: 'forbidden' })
  if (caller === 'check_failed') return json(req, 500, { error: 'auth_check_failed' })

  // 2. Check the input
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return json(req, 400, { error: 'bad_request' })
  }
  const input = parseInput(body)
  if (!input) return json(req, 400, { error: 'bad_request' })
  const { source_type: type, id, resend } = input

  // service_role client: bypasses RLS, so every query below is written carefully.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  try {
    // 3. Load the donation and check it may get a receipt
    const donation = await loadDonation(db, type, id)
    if (!donation) return json(req, 404, { error: 'not_found' })
    if (!isEligible(type, donation.status, donation.kind)) {
      return json(req, 409, { error: 'not_eligible', message: notEligibleMessage(type, donation.status, donation.kind) })
    }

    // 4. Reuse this donation's receipt if it already has one,
    // 5. otherwise create it (the amount is only needed for a new receipt).
    let row = await findReceipt(db, type, id)
    let createdNow = false
    if (!row) {
      if (donation.amount === null) {
        return json(req, 422, { error: 'amount_unknown', message: 'Amount unknown – set the slip amount first' })
      }
      const result = await createReceipt(db, type, id, { ...donation, amount: donation.amount })
      row = result.row
      createdNow = result.created
    }

    const reply = (r: ReceiptRow, pdfPath: string | null) =>
      json(req, 200, { receipt_no: r.receipt_no, email_status: r.email_status, email_error: r.email_error, pdf_path: pdfPath })

    if (!createdNow) {
      // Already emailed and no resend asked: just return it
      if (row.email_status === 'sent' && !resend) return reply(row, row.pdf_path)
      // Another call created this receipt seconds ago and is still working on it
      const stillWorking = !row.pdf_path || (row.email_status === 'pending' && row.sent_count === 0)
      if (stillWorking && !resend && isRecent(row.created_at)) {
        return json(req, 409, {
          error: 'receipt_in_progress',
          message: 'This receipt is being created right now. Try again in a minute.',
        })
      }
    }

    const { bytes, pdfPath } = await getOrCreatePdf(db, row, donation.slipReference)

    // 7. Email it. An email failure is saved on the row, never a failed request.
    let emailStatus: 'sent' | 'failed' = 'sent'
    let emailError: string | null = null
    try {
      await sendEmail(row, bytes)
    } catch (err) {
      emailStatus = 'failed'
      emailError = shortError(err)
      console.error(`issue-receipt ${row.receipt_no}: ${emailError}`)
    }

    const now = new Date().toISOString()
    const { error: saveError } = await db
      .from('donation_receipts')
      .update(
        emailStatus === 'sent'
          ? { email_status: 'sent', email_error: null, sent_count: row.sent_count + 1, last_sent_at: now }
          : { email_status: 'failed', email_error: emailError },
      )
      .eq('id', row.id)
    if (saveError) console.error(`issue-receipt ${row.receipt_no}: email status save failed ${saveError.code ?? ''}`)

    return json(req, 200, { receipt_no: row.receipt_no, email_status: emailStatus, email_error: emailError, pdf_path: pdfPath })
  } catch (err) {
    const reason = shortError(err)
    console.error(`issue-receipt ${type} ${id}: ${reason}`)
    return json(req, 500, { error: reason })
  }
})
