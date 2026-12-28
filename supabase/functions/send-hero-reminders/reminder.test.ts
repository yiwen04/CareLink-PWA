import { describe, expect, it } from 'vitest'
import { buildReminderEmail, firstName, malaysiaToday, mayProcess, needsReminder, readBrevoStatus } from './reminder'

describe('malaysiaToday', () => {
  it('uses the Malaysia day and month', () => {
    // 6 Jan 16:00 UTC is already 7 Jan in Kuala Lumpur
    expect(malaysiaToday(new Date('2027-01-06T16:00:00Z'))).toEqual({ period: '2027-01-01', month: 'January', day: 7 })
    expect(malaysiaToday(new Date('2027-01-06T15:59:59Z')).day).toBe(6)
    expect(malaysiaToday(new Date('2026-12-31T17:00:00Z'))).toEqual({ period: '2027-01-01', month: 'January', day: 1 })
  })
})

describe('needsReminder', () => {
  it('reminds only heroes who have not paid', () => {
    expect(needsReminder('not_paid')).toBe(true)
    expect(needsReminder('rejected')).toBe(true)
    for (const status of ['paid', 'pending', 'not_tracked', 'missed', null, undefined]) {
      expect(needsReminder(status)).toBe(false)
    }
  })
})

describe('mayProcess', () => {
  it('allows everyone only when the test address does not exist', () => {
    expect(mayProcess('a@example.com', undefined)).toBe(true)
  })

  it('allows only the test address, ignoring capital letters and spaces', () => {
    expect(mayProcess('Test@Example.com', ' tEST@example.COM ')).toBe(true)
    expect(mayProcess('other@example.com', 'test@example.com')).toBe(false)
  })

  it('allows nobody when the test address is blank', () => {
    expect(mayProcess('a@example.com', '')).toBe(false)
    expect(mayProcess('', '  ')).toBe(false)
  })
})

describe('readBrevoStatus', () => {
  it('knows accepted emails', () => {
    expect(readBrevoStatus(201)).toEqual({ result: 'sent', stop: false })
  })

  it('retries only a clear refusal', () => {
    expect(readBrevoStatus(400)).toEqual({ result: 'refused', stop: false })
    for (const status of [408, 500, 502, 503, 504, 302]) {
      expect(readBrevoStatus(status)).toEqual({ result: 'unknown', stop: false })
    }
  })

  it('stops at the sending limit or an account problem', () => {
    for (const status of [401, 402, 403, 429]) {
      expect(readBrevoStatus(status)).toEqual({ result: 'refused', stop: true })
    }
  })
})

describe('buildReminderEmail', () => {
  const email = buildReminderEmail({
    heroId: '123e4567-e89b-12d3-a456-426614174000',
    donorName: '  Aisha<b> Test',
    amount: 1234.5,
    month: 'January',
    siteUrl: 'https://carelink.example/',
  })

  it('has the month, amount and private link', () => {
    expect(email.subject).toBe('A gentle note about your Kids Heroes gift')
    expect(email.html).toContain('your January gift of RM 1,234.50 yet')
    expect(email.html).toContain('href="https://carelink.example/hero/123e4567-e89b-12d3-a456-426614174000"')
    expect(email.html).toContain('turn these reminders off')
  })

  it('uses the first name only, made safe for HTML', () => {
    expect(firstName(' Aisha binti Test ')).toBe('Aisha')
    expect(email.html).toContain('Dear Aisha&lt;b&gt;,')
    expect(email.html).not.toContain('Test')
  })
})
