import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { CODE_LENGTH, emailError, otpErrorMessage, RESEND_COOLDOWN_SECONDS, secondsLeft } from '../utils/donorLogin'

// Donor login with a 6-digit code sent by email (no password).
// Step 1: sendCode(email) → Supabase emails a code.
// Step 2: verify(code)    → Supabase checks it and logs the donor in.
//         useSession() then sees the new session.
// Returns { step, email, sending, verifying, error, cooldown, sendCode, resend, verify, changeEmail }
export function useDonorOtp() {
  const [step, setStep] = useState('email') // 'email' | 'code'
  const [email, setEmail] = useState('') // the email the code was sent to
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState(null)
  const [resendAt, setResendAt] = useState(0) // time (ms) the resend button works again
  const [now, setNow] = useState(() => Date.now())

  // Tick once a second while the cooldown runs, so the countdown updates
  useEffect(() => {
    if (!resendAt) return
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t >= resendAt) setResendAt(0)
    }, 1000)
    return () => clearInterval(timer)
  }, [resendAt])

  const request = useCallback(async (address) => {
    setSending(true)
    setError(null)
    // shouldCreateUser: a first-time donor gets an account on the fly.
    // The account only sees donations once the email is verified by the code.
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: address,
      options: { shouldCreateUser: true },
    })
    setSending(false)
    if (sendError) {
      setError(otpErrorMessage(sendError, 'send'))
      return false
    }
    const t = Date.now()
    setNow(t)
    setResendAt(t + RESEND_COOLDOWN_SECONDS * 1000)
    return true
  }, [])

  const sendCode = useCallback(
    async (typed) => {
      const address = (typed ?? '').trim()
      const invalid = emailError(address)
      if (invalid) {
        setError(invalid)
        return
      }
      if (await request(address)) {
        setEmail(address)
        setStep('code')
      }
    },
    [request]
  )

  const resend = useCallback(() => request(email), [request, email])

  const verify = useCallback(
    async (code) => {
      if (code.length !== CODE_LENGTH) {
        setError('Please enter the 6-digit code from the email.')
        return
      }
      setVerifying(true)
      setError(null)
      const { error: verifyError } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
      setVerifying(false)
      if (verifyError) setError(otpErrorMessage(verifyError, 'verify'))
    },
    [email]
  )

  const changeEmail = useCallback(() => {
    setStep('email')
    setError(null)
  }, [])

  return {
    step,
    email,
    sending,
    verifying,
    error,
    cooldown: secondsLeft(resendAt, now),
    sendCode,
    resend,
    verify,
    changeEmail,
  }
}
