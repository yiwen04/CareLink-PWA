// Pure helpers for send-hero-reminders (no Deno or network code),
// so Vitest can test them.
import { DEFAULT_SITE_URL, escapeHtml, formatRM } from '../issue-receipt/receipt.ts'

export const FIRST_REMINDER_DAY = 7 // of the month, Malaysia time

const KL_OFFSET_MS = 8 * 60 * 60 * 1000 // Malaysia is always UTC+8
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// Today in Malaysia: { period: '2027-01-01', month: 'January', day: 7 }
export function malaysiaToday(now: Date): { period: string; month: string; day: number } {
  const kl = new Date(now.getTime() + KL_OFFSET_MS) // UTC fields now hold the KL clock
  return {
    period: `${kl.toISOString().slice(0, 7)}-01`,
    month: MONTH_NAMES[kl.getUTCMonth()],
    day: kl.getUTCDate(),
  }
}

// Only these month statuses get a reminder (see hero_month_status in the database).
// Never 'paid', 'pending' (waiting for the admin) or 'not_tracked'.
export function needsReminder(monthStatus: unknown): boolean {
  return monthStatus === 'not_paid' || monthStatus === 'rejected'
}

// testEmail: the REMINDER_TEST_EMAIL secret. While it exists, only that address
// is processed, ignoring capital letters. A blank value matches nobody, so an
// emptied secret can never open sending to everyone: it must be removed.
export function mayProcess(donorEmail: string, testEmail: string | undefined): boolean {
  if (testEmail === undefined) return true
  const wanted = testEmail.trim().toLowerCase()
  return wanted !== '' && donorEmail.trim().toLowerCase() === wanted
}

// What Brevo's answer means for the hero_reminders row:
//   'sent'    → accepted
//   'refused' → clearly not sent: saved as failed, tried again on the next run
//   'unknown' → may have gone out: stays 'sending', never tried again
// stop: every other email would fail too (sending limit, or a key / account
// problem), so end this run.
export function readBrevoStatus(status: number): { result: 'sent' | 'refused' | 'unknown'; stop: boolean } {
  if (status >= 200 && status < 300) return { result: 'sent', stop: false }
  if (status >= 400 && status < 500 && status !== 408) {
    return { result: 'refused', stop: [401, 402, 403, 429].includes(status) }
  }
  return { result: 'unknown', stop: false }
}

// "Aisha binti Test" → "Aisha", the same rule as get_hero_status
export function firstName(donorName: string): string {
  return donorName.trim().split(' ')[0]
}

export type ReminderEmail = { subject: string; html: string }

// The agreed wording (docs/specs/US10.md).
// siteUrl: the PUBLIC_SITE_URL secret (may be empty or end with "/").
export function buildReminderEmail(p: {
  heroId: string
  donorName: string
  amount: number
  month: string
  siteUrl: string | undefined
}): ReminderEmail {
  const base = (p.siteUrl ?? '').trim().replace(/\/+$/, '') || DEFAULT_SITE_URL
  const url = escapeHtml(`${base}/hero/${p.heroId}`)
  const html = `<!DOCTYPE html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#1B1B33;line-height:1.5">
<p>Dear ${escapeHtml(firstName(p.donorName))}, thank you for being a Kids Hero.</p>
<p>We haven't recorded your ${p.month} gift of ${formatRM(p.amount)} yet. If you have already transferred it, you can upload the receipt on your Kids Hero page. If this month isn't possible, that's completely fine.</p>
<p>Thank you for all you have given.</p>
<p><a href="${url}" style="display:inline-block;background:#36368C;color:#FFFFFF;font-weight:bold;text-decoration:none;padding:12px 24px;border-radius:24px">Open my Kids Hero page</a></p>
<p style="color:#54546E;font-size:13px">You can turn these reminders off on the same page.</p>
</body></html>`
  return { subject: 'A gentle note about your Kids Heroes gift', html }
}
