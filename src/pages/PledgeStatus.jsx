import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PageTitle from '../components/PageTitle'
import { usePledgeStatus } from '../hooks/usePledgeStatus'
import { formatDate, formatRM, pledgeAmount } from '../utils/format'
import { forgetPledgeId, getPledgeId } from '../utils/pledgeStorage'

const CARD = 'rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8'
const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors bg-primary text-white hover:bg-brand disabled:opacity-60 disabled:hover:bg-primary'
const SECONDARY =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors border-2 border-primary text-primary hover:bg-accent disabled:opacity-60'

// Text for each status
const statusText = {
  pending: {
    pill: 'Pending',
    pillClass: 'bg-needed-bg text-needed-text',
    message: "We're checking your transfer. We'll confirm your pledge once it arrives.",
  },
  confirmed: {
    pill: 'Confirmed',
    pillClass: 'bg-green-100 text-green-800',
    message: 'Your pledge is confirmed. Thank you for your support!',
  },
  rejected: {
    pill: 'Not confirmed',
    pillClass: 'bg-urgent-bg text-urgent-text',
    message: "The home couldn't match a transfer to this pledge. You can pledge again any time.",
  },
  redirected: {
    pill: 'General Fund',
    pillClass: 'bg-accent text-brand',
    message: 'This item was already fully funded, so your donation went to the General Fund. Thank you!',
  },
}

// Donor's pledge page: /pledge/status/:id.
// No login: the id in the address works like a private link.
export default function PledgeStatus() {
  const { id } = useParams()
  const { pledge, loading, error, notFound, reload } = usePledgeStatus(id)
  const [checking, setChecking] = useState(false)

  // If the saved id no longer exists, stop showing "My latest pledge" in the menu
  useEffect(() => {
    if (notFound && getPledgeId() === id) forgetPledgeId()
  }, [notFound, id])

  async function checkAgain() {
    setChecking(true)
    await reload()
    setChecking(false)
  }

  const backLink = (
    <Link to="/" className={SECONDARY}>
      Back to wish list
    </Link>
  )

  if (loading) {
    return (
      <div className="mx-auto max-w-[640px]">
        <p className={`${CARD} text-muted`} data-cy="pledge-status-loading">Loading your pledge…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[640px]">
        <div className="rounded-[22px] bg-urgent-bg p-5" role="alert" data-cy="pledge-status-error">
          <p className="text-urgent-text">{error}</p>
          <button
            onClick={checkAgain}
            disabled={checking}
            className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text disabled:opacity-60"
          >
            {checking ? 'Trying…' : 'Try again'}
          </button>
        </div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-[640px]" data-cy="pledge-status-not-found">
        <PageTitle sentence title="Pledge not found" />
        <div className={CARD}>
          <p className="mb-5">This link doesn't match a pledge. Please check the address.</p>
          {backLink}
        </div>
      </div>
    )
  }

  const text = statusText[pledge.status] ?? statusText.pending
  const amount = pledgeAmount(pledge.qty, pledge.unit_price)

  return (
    <div className="mx-auto max-w-[640px]" data-cy={`pledge-status-${pledge.status}`}>
      <PageTitle sentence title={`Thank you, ${pledge.first_name}!`} />

      <div className={CARD}>
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 font-semibold break-words">
            {pledge.qty} × {pledge.item_name}
          </p>
          <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${text.pillClass}`} data-cy="pledge-status-pill">
            {text.pill}
          </span>
        </div>
        {amount !== null && (
          <p className="mt-1 font-display text-[34px] font-extrabold leading-tight tracking-[-0.03em] text-brand lg:text-[40px]">
            {formatRM(amount)}
          </p>
        )}
        <p className="mt-1 text-sm text-muted">
          Pledged on {formatDate(pledge.created_at)} · Reference{' '}
          <span className="font-semibold text-ink">{id.slice(0, 8).toUpperCase()}</span>
        </p>

        <p className="mt-5 rounded-2xl bg-accent p-4 text-brand" data-cy="pledge-status-message">
          {text.message}
        </p>

        <div className={`mt-5 grid gap-3 ${pledge.status === 'pending' ? 'md:grid-cols-2' : ''}`}>
          {pledge.status === 'pending' && (
            <button onClick={checkAgain} disabled={checking} className={PRIMARY} data-cy="pledge-check-again">
              {checking ? 'Checking…' : 'Check again'}
            </button>
          )}
          {backLink}
        </div>
      </div>
    </div>
  )
}
