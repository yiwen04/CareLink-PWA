import { describe, expect, it } from 'vitest'
import { cleanCode, emailError, otpErrorMessage, secondsLeft } from './donorLogin'

describe('emailError', () => {
  it('accepts a normal email, with spaces around it', () => {
    expect(emailError('donor@example.com')).toBeNull()
    expect(emailError('  donor@example.com ')).toBeNull()
  })

  it('rejects anything else', () => {
    expect(emailError('')).not.toBeNull()
    expect(emailError(undefined)).not.toBeNull()
    expect(emailError('donor@example')).not.toBeNull()
    expect(emailError('not an email')).not.toBeNull()
    expect(emailError(`${'a'.repeat(200)}@example.com`)).not.toBeNull()
  })
})

describe('cleanCode', () => {
  it('keeps at most 6 digits', () => {
    expect(cleanCode('123 456')).toBe('123456')
    expect(cleanCode('12a3')).toBe('123')
    expect(cleanCode('12345678')).toBe('123456')
    expect(cleanCode(null)).toBe('')
  })
})

describe('secondsLeft', () => {
  it('counts down in whole seconds and stops at 0', () => {
    expect(secondsLeft(10_000, 0)).toBe(10)
    expect(secondsLeft(10_000, 9_001)).toBe(1)
    expect(secondsLeft(10_000, 10_000)).toBe(0)
    expect(secondsLeft(10_000, 20_000)).toBe(0)
    expect(secondsLeft(null, 5)).toBe(0)
  })
})

describe('otpErrorMessage', () => {
  it('explains rate limits', () => {
    expect(otpErrorMessage({ status: 429, code: 'over_email_send_rate_limit' }, 'send')).toMatch(/Too many requests/)
    expect(otpErrorMessage({ status: 400, code: 'over_request_rate_limit' }, 'verify')).toMatch(/Too many requests/)
  })

  it('explains a wrong or expired code', () => {
    expect(otpErrorMessage({ status: 403, code: 'otp_expired' }, 'verify')).toMatch(/wrong or has expired/)
  })

  it('explains an invalid email', () => {
    expect(otpErrorMessage({ status: 400, code: 'email_address_invalid' }, 'send')).toMatch(/valid email/)
  })

  it('explains a network problem', () => {
    expect(otpErrorMessage({ name: 'AuthRetryableFetchError', status: 0 }, 'send')).toMatch(/connection/)
  })

  it('has a general fallback for each step', () => {
    expect(otpErrorMessage({ status: 500 }, 'send')).toMatch(/couldn't send/)
    expect(otpErrorMessage({ status: 500 }, 'verify')).toMatch(/couldn't check/)
    expect(otpErrorMessage(null, 'send')).toMatch(/couldn't send/)
  })
})
