import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Wordmark from '../components/Wordmark'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [loggingOut, setLoggingOut] = useState(false)
  const auth = useAuth()

  // A donor logged in on "My donations" (email code) is not an admin.
  // Show a clear note instead of the form. Not while this form is itself
  // logging someone in (handleSubmit signs a non-admin out again).
  const donorSession = !loading && !auth.loading && !auth.error && auth.session && !auth.isAdmin

  async function logOutDonor() {
    setLoggingOut(true)
    await supabase.auth.signOut()
    setLoggingOut(false)
  }

  async function handleSubmit(e) {
    e.preventDefault() // stop the browser from reloading the page on submit
    setError(null)

    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)

    // 1. Ask Supabase Auth to check the email + password.
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (loginError) {
      setLoading(false)
      // One message for both "wrong email" and "wrong password", so the form
      // does not reveal which emails have accounts.
      setError('Email or password is incorrect.')
      return
    }

    // 2. Logged in. Now ask the database whether this user is an admin.
    //    is_admin() runs on the server, so the answer cannot be faked.
    const { data: isAdmin, error: rpcError } = await supabase.rpc('is_admin')
    if (rpcError || !isAdmin) {
      await supabase.auth.signOut() // throw away the session
      setLoading(false)
      setError(
        rpcError
          ? 'We could not check your access. Please try again.'
          : "This account doesn't have admin access."
      )
      return
    }

    // 3. Admin confirmed. "replace" so Back doesn't return to the login form.
    navigate('/admin/wishlist', { replace: true })
  }

  const inputClass =
    'h-[52px] w-full rounded-2xl border border-muted/70 bg-white px-4 text-ink outline-none focus:border-primary focus:ring-1 focus:ring-primary'
  const cardClass = 'space-y-5 rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8'
  const buttonClass =
    'min-h-14 w-full rounded-full bg-primary px-6 font-display text-[17px] font-semibold text-white transition-colors hover:bg-brand disabled:opacity-60 disabled:hover:bg-primary'
  const title = (
    <h1 className="font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">Admin log in</h1>
  )

  return (
    // One white card in the middle of the screen. Phone: near the top, so the keyboard doesn't cover it.
    <div className="flex min-h-screen justify-center px-5 py-8 font-sans text-ink md:items-center">
      <main className="w-full max-w-[480px]">
        <div className="mb-5 flex items-center justify-center gap-2">
          <img
            src="/logo-mark.png"
            alt=""
            width="40"
            height="40"
            className="h-10 w-10 object-contain"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
          <Wordmark />
        </div>
        {donorSession ? (
          <div className={cardClass} data-cy="admin-login-donor-session">
            {title}
            <p className="text-ink">You're signed in as a donor. Log out to sign in as admin.</p>
            <button
              type="button"
              onClick={logOutDonor}
              disabled={loggingOut}
              className={buttonClass}
              data-cy="admin-login-donor-logout"
            >
              {loggingOut ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className={cardClass}
          data-cy="admin-login-form"
        >
          {title}

          <label className="block">
            <span className="mb-2 block font-semibold text-ink">Email</span>
            <input
              type="email"
              autoComplete="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              data-cy="admin-email"
            />
          </label>

          <label className="block">
            <span className="mb-2 block font-semibold text-ink">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              data-cy="admin-password"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text"
              data-cy="admin-login-error"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={buttonClass}
            data-cy="admin-login-submit"
          >
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        )}

        <Link to="/" className="mx-auto mt-3 flex min-h-11 w-fit items-center font-semibold text-primary hover:underline">
          ← Back to wishlist
        </Link>
      </main>
    </div>
  )
}
