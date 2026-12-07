import { useState } from 'react'
import FormField from './FormField'
import { useDonorOtp } from '../hooks/useDonorOtp'
import { cleanCode, CODE_LENGTH } from '../utils/donorLogin'

const PRIMARY =
  'w-full rounded-full bg-primary py-3 font-display text-sm font-semibold uppercase tracking-widest text-white disabled:opacity-50'
const SECONDARY =
  'w-full rounded-full border-2 border-primary py-3 font-display text-sm font-semibold uppercase tracking-widest text-primary disabled:opacity-50'
const INPUT = 'w-full glass-input border border-line px-4 py-3 text-ink outline-none focus:border-primary'

// "My donations" login: email → 6-digit code. No password.
// initialEmail: prefilled from router state (may be ''). Never from the URL.
// After a correct code, Supabase logs the donor in and the page switches by itself.
export default function DonorLoginForm({ initialEmail }) {
  const { step, email, sending, verifying, error, cooldown, sendCode, resend, verify, changeEmail } = useDonorOtp()
  const [typedEmail, setTypedEmail] = useState(initialEmail)
  const [code, setCode] = useState('')

  function handleSend(e) {
    e.preventDefault()
    setCode('')
    sendCode(typedEmail)
  }

  function handleVerify(e) {
    e.preventDefault()
    verify(code)
  }

  const errorBox = error && (
    <p role="alert" className="rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="donor-login-error">
      {error}
    </p>
  )

  if (step === 'email') {
    return (
      <form onSubmit={handleSend} noValidate className="glass-strong space-y-5 rounded-[32px] p-6" data-cy="donor-email-form">
        <FormField id="donor-email" label="Email" hint="We'll email you a 6-digit code. No password needed.">
          <input
            id="donor-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={typedEmail}
            onChange={(e) => setTypedEmail(e.target.value)}
            aria-describedby="donor-email-msg"
            className={INPUT}
            data-cy="donor-email"
          />
        </FormField>
        {errorBox}
        <button type="submit" disabled={sending} className={PRIMARY} data-cy="donor-send-code">
          {sending ? 'Sending…' : 'Send code'}
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleVerify} noValidate className="glass-strong space-y-5 rounded-[32px] p-6" data-cy="donor-code-form">
      <p className="text-sm text-muted">
        We sent a 6-digit code to <span className="font-semibold text-ink break-all">{email}</span>. It may take a
        minute, and check your spam folder too.
      </p>
      <FormField id="donor-code" label="6-digit code">
        <input
          id="donor-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={CODE_LENGTH}
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(cleanCode(e.target.value))}
          className={`${INPUT} text-center text-2xl tracking-[0.5em]`}
          data-cy="donor-code"
        />
      </FormField>
      {errorBox}
      <button
        type="submit"
        disabled={verifying || code.length !== CODE_LENGTH}
        className={PRIMARY}
        data-cy="donor-verify"
      >
        {verifying ? 'Checking…' : 'Log in'}
      </button>
      <button
        type="button"
        onClick={resend}
        disabled={sending || cooldown > 0}
        className={SECONDARY}
        data-cy="donor-resend"
      >
        {sending ? 'Sending…' : cooldown > 0 ? `Resend code (${cooldown}s)` : 'Resend code'}
      </button>
      <button
        type="button"
        onClick={() => {
          setCode('')
          changeEmail()
        }}
        className="block min-h-11 w-full text-center text-sm font-semibold text-primary"
        data-cy="donor-change-email"
      >
        Use a different email
      </button>
    </form>
  )
}
