import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import PageTitle from '../components/PageTitle'
import DonorLoginForm from '../components/DonorLoginForm'
import DonationHistory from '../components/DonationHistory'
import { useSession } from '../hooks/useSession'
import { supabase } from '../lib/supabase'

// /my-donations (US07): a donor logs in with an email code and sees every
// pledge and Kids Heroes subscription made with that email, plus e-receipts.
// Router state { email } (from the thank-you page) prefills the login form.
// The email is never put in the URL (PDPA).
export default function MyDonations() {
  const session = useSession()
  const { state } = useLocation()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState(null)

  async function logOut() {
    setLoggingOut(true)
    setLogoutError(null)
    const { error } = await supabase.auth.signOut()
    setLoggingOut(false)
    if (error) setLogoutError("Couldn't log out. Please try again.")
  }

  let body
  if (session === undefined) {
    body = (
      <p className="max-w-[480px] rounded-[22px] bg-white p-5 text-muted" data-cy="my-donations-checking">
        Checking your login…
      </p>
    )
  } else if (!session) {
    body = <DonorLoginForm initialEmail={typeof state?.email === 'string' ? state.email : ''} />
  } else {
    body = (
      <>
        <div className="mb-5 flex items-center justify-between gap-3 rounded-[22px] bg-white px-4 py-3 md:px-5 lg:mb-8">
          <p className="min-w-0 text-sm text-muted">
            Signed in as{' '}
            <span className="font-semibold break-all text-ink" data-cy="my-donations-email">
              {session.user.email}
            </span>
          </p>
          <button
            type="button"
            onClick={logOut}
            disabled={loggingOut}
            className="min-h-11 shrink-0 rounded-full border-2 border-primary px-4 font-display text-[15px] font-semibold text-primary transition-colors hover:bg-accent disabled:opacity-50"
            data-cy="my-donations-logout"
          >
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
        {logoutError && (
          <p role="alert" className="mb-4 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text">
            {logoutError}
          </p>
        )}
        <DonationHistory userId={session.user.id} />
      </>
    )
  }

  return (
    <div data-cy="my-donations">
      <PageTitle title="My donations" description="Your pledges, Kids Heroes gifts and e-receipts in one place." />
      {body}
    </div>
  )
}
