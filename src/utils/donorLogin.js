// Pure helpers for the donor email-code login on "My donations" (US07).

export const RESEND_COOLDOWN_SECONDS = 60
export const CODE_LENGTH = 6

// Same pattern as the pledge and Kids Heroes forms
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Returns an error message, or null when the email looks fine.
export function emailError(email) {
  const value = (email ?? '').trim()
  if (!emailPattern.test(value) || value.length > 200) return 'Please enter a valid email, e.g. name@example.com.'
  return null
}

// Keep digits only, at most 6 (people often paste "123 456").
export function cleanCode(text) {
  return (text ?? '').replace(/\D/g, '').slice(0, CODE_LENGTH)
}

// Whole seconds until the resend button works again (0 = ready).
export function secondsLeft(untilMs, nowMs = Date.now()) {
  if (!untilMs) return 0
  return Math.max(0, Math.ceil((untilMs - nowMs) / 1000))
}

// A friendly message for a Supabase Auth error.
// step: 'send' (signInWithOtp) or 'verify' (verifyOtp).
export function otpErrorMessage(error, step) {
  const code = error?.code ?? ''
  const status = error?.status ?? null

  // No answer from the server (offline, blocked)
  if (error?.name === 'AuthRetryableFetchError' || status === 0) {
    return "Couldn't reach the server. Check your connection and try again."
  }
  if (status === 429 || code.includes('rate_limit')) {
    return 'Too many requests. Please wait a minute, then try again.'
  }
  if (code === 'email_address_invalid' || code === 'validation_failed') {
    return 'Please enter a valid email, e.g. name@example.com.'
  }
  if (step === 'verify' && (code === 'otp_expired' || status === 401 || status === 403)) {
    return 'That code is wrong or has expired. Check the latest email, or resend a new code.'
  }
  return step === 'verify'
    ? "We couldn't check that code. Please try again."
    : "We couldn't send the code. Please try again in a moment."
}
