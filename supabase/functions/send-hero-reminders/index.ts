// send-hero-reminders: one gentle email a month to active Kids Heroes who have
// not given yet (US10). Started once a day, 9:00 am Malaysia time, by pg_cron
// (see the migration ..._hero_reminder_schedule.sql). Never called by the website.
//
// POST with the header x-cron-secret. Anything else is refused (401).
//   - Does nothing while REMINDERS_ENABLED is not exactly 'true'.
//   - Does nothing before the 7th of the month (Malaysia time).
//   - One email per hero per month: the hero_reminders row is saved as 'sending'
//     BEFORE the email goes out, so two runs can't email the same person.
// Response: { skipped: '<why>' } or { sent, failed, unclear, stopped }
//
// Secrets (Supabase dashboard → Edge Functions → Secrets, never in the repo):
//   CRON_SECRET          the same value as 'hero_cron_secret' in Supabase Vault
//   REMINDERS_ENABLED    'true' = on. Anything else = off
//   REMINDER_TEST_EMAIL  while it exists, only heroes with this address are processed
//   BREVO_API_KEY, RECEIPT_FROM_EMAIL, RECEIPT_FROM_NAME, optional PUBLIC_SITE_URL
//                        (shared with issue-receipt)
//
// Deploy with --no-verify-jwt: the caller is the database, not a logged-in user.
// The secret header is checked below.
//
// Logs contain only codes, ids and counts: never names or emails.

import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2'
import { shortError } from '../issue-receipt/receipt.ts'
import {
  buildReminderEmail,
  FIRST_REMINDER_DAY,
  malaysiaToday,
  mayProcess,
  needsReminder,
  readBrevoStatus,
  type ReminderEmail,
} from './reminder.ts'

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email'
const BREVO_TIMEOUT_MS = 15_000
// Supabase stops a function after 150 s (free plan). Stop taking new heroes
// before that; the rest get their email on the next daily run.
const RUN_BUDGET_MS = 110_000
const PAGE_SIZE = 500

type Hero = { id: string; donor_name: string; donor_email: string; amount: number | string }
type Mailer = { apiKey: string; fromEmail: string; fromName: string }

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

// Compare fixed-length hashes, so the time taken says nothing about the secret
async function sameSecret(given: string, expected: string): Promise<boolean> {
  const hash = async (text: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  const [a, b] = await Promise.all([hash(given), hash(expected)])
  let difference = 0
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i]
  return difference === 0
}

// Active heroes with reminders on, page by page
async function loadHeroes(db: SupabaseClient): Promise<Hero[]> {
  const heroes: Hero[] = []
  let lastId: string | null = null
  while (true) {
    let query = db
      .from('subscriptions')
      .select('id, donor_name, donor_email, amount')
      .eq('status', 'active')
      .eq('reminders_enabled', true)
      .order('id')
      .limit(PAGE_SIZE)
    if (lastId) query = query.gt('id', lastId)
    const { data, error } = await query
    if (error) throw new Error('heroes_load_failed')
    heroes.push(...(data as Hero[]))
    if (data.length < PAGE_SIZE) return heroes
    lastId = data[data.length - 1].id
  }
}

// Take this hero's reminder for the month. true = this run, and only this run, may email.
async function claim(db: SupabaseClient, heroId: string, period: string): Promise<boolean> {
  const { error } = await db
    .from('hero_reminders')
    .insert({ subscription_id: heroId, period, status: 'sending' })
  if (!error) return true
  if (error.code !== '23505') throw new Error('claim_failed')

  // There is a row already. Only a clear refusal ('failed') may be tried again:
  // one atomic update, so of two runs only one gets the row back.
  const { data, error: retryError } = await db
    .from('hero_reminders')
    .update({ status: 'sending', error: null })
    .eq('subscription_id', heroId)
    .eq('period', period)
    .eq('status', 'failed')
    .select('subscription_id')
  if (retryError) throw new Error('claim_failed')
  return data.length === 1
}

async function sendEmail(mailer: Mailer, hero: Hero, email: ReminderEmail) {
  let res: Response
  try {
    res = await fetch(BREVO_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'api-key': mailer.apiKey },
      body: JSON.stringify({
        sender: { name: mailer.fromName, email: mailer.fromEmail },
        to: [{ email: hero.donor_email, name: hero.donor_name }],
        subject: email.subject,
        htmlContent: email.html,
      }),
    })
  } catch {
    // Timeout or lost connection: it may have gone out
    return { result: 'unknown' as const, stop: false, code: 'email_no_answer' }
  }
  return { ...readBrevoStatus(res.status), code: `email_http_${res.status}` }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' })

  // 1. Only our own daily job. No secret set = nobody gets in.
  const secret = Deno.env.get('CRON_SECRET')
  if (!secret || !(await sameSecret(req.headers.get('x-cron-secret') ?? '', secret))) {
    return json(401, { error: 'unauthorized' })
  }

  // 2. Switched on, and late enough in the month?
  if (Deno.env.get('REMINDERS_ENABLED') !== 'true') return json(200, { skipped: 'disabled' })
  const { period, month, day } = malaysiaToday(new Date())
  if (day < FIRST_REMINDER_DAY) return json(200, { skipped: 'too_early' })

  const apiKey = Deno.env.get('BREVO_API_KEY')
  const fromEmail = Deno.env.get('RECEIPT_FROM_EMAIL')
  const fromName = Deno.env.get('RECEIPT_FROM_NAME')
  if (!apiKey || !fromEmail || !fromName) return json(500, { error: 'email_not_configured' })
  const testEmail = Deno.env.get('REMINDER_TEST_EMAIL')

  // service_role client: bypasses RLS, so every query is written carefully.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  const startedAt = Date.now()
  const counts = { sent: 0, failed: 0, unclear: 0 }
  let stopped: string | null = null

  try {
    const heroes = (await loadHeroes(db)).filter((hero) => mayProcess(hero.donor_email, testEmail))

    for (const hero of heroes) {
      if (Date.now() - startedAt > RUN_BUDGET_MS) {
        stopped = 'out_of_time'
        break
      }

      // 3. Asked right before sending, so a payment made a moment ago counts
      const { data: status, error: statusError } = await db.rpc('hero_month_status', {
        p_sub_id: hero.id,
        p_period: period,
      })
      if (statusError) throw new Error('status_load_failed')
      if (!needsReminder(status)) continue

      // 4. Save first, then email
      if (!(await claim(db, hero.id, period))) continue
      const email = buildReminderEmail({
        heroId: hero.id,
        donorName: hero.donor_name,
        amount: Number(hero.amount),
        month,
        siteUrl: Deno.env.get('PUBLIC_SITE_URL'),
      })
      const { result, stop, code } = await sendEmail({ apiKey, fromEmail, fromName }, hero, email)

      // 5. Save what happened. Unclear: the row stays 'sending' and is never retried.
      const change =
        result === 'sent'
          ? { status: 'sent', error: null, sent_at: new Date().toISOString() }
          : result === 'refused'
            ? { status: 'failed', error: code }
            : { error: code }
      const { error: saveError } = await db
        .from('hero_reminders')
        .update(change)
        .eq('subscription_id', hero.id)
        .eq('period', period)
      // Not saved = still 'sending', so no second email
      if (saveError) console.error(`send-hero-reminders ${hero.id}: save failed ${saveError.code ?? ''}`)

      if (result === 'sent') counts.sent += 1
      else if (result === 'refused') counts.failed += 1
      else counts.unclear += 1
      if (result !== 'sent') console.error(`send-hero-reminders ${hero.id}: ${code}`)

      if (stop) {
        stopped = code
        break
      }
    }
  } catch (err) {
    const reason = shortError(err)
    console.error(`send-hero-reminders: ${reason}`)
    return json(500, { error: reason, ...counts })
  }

  console.log(`send-hero-reminders ${period}: ${JSON.stringify({ ...counts, stopped })}`)
  return json(200, { ...counts, stopped })
})
