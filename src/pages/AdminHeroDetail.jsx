import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useHero } from '../hooks/useHero'
import { usePendingDecision } from '../hooks/usePendingDecision'
import DetailRow from '../components/DetailRow'
import ReceiptColumns from '../components/ReceiptColumns'
import ReceiptPreview from '../components/ReceiptPreview'
import SlipDetailsCard from '../components/SlipDetailsCard'
import DecisionSheet from '../components/DecisionSheet'
import EReceiptCard from '../components/EReceiptCard'
import { issueReceipt } from '../lib/receipts'
import { approvalMessage, canHaveReceipt } from '../utils/eReceipt'
import { formatDate, formatRM } from '../utils/format'

// What to say when a subscription is no longer waiting
const doneText = {
  active: 'This Kids Hero is already active.',
  failed: 'This Kids Hero was already marked as failed.',
}

const LIST = '/admin/donations?tab=heroes'

// Admin: one Kids Hero subscription with its receipt, and Activate / Mark failed.
export default function AdminHeroDetail() {
  const { id } = useParams() // from the address /admin/heroes/:id
  const navigate = useNavigate()
  // Opened from the Recent tab? Then "Back" returns there. Only admin paths are accepted.
  const from = useLocation().state?.back
  const backTo = typeof from === 'string' && from.startsWith('/admin/') ? from : LIST
  const { hero, receiptUrl, receiptError, loading, loadError } = useHero(id)
  const { decide, deciding, decisionError, clearError } = usePendingDecision('subscriptions', id)
  const [sheet, setSheet] = useState(null) // null, 'activate' or 'fail'
  const [issuing, setIssuing] = useState(false) // making the e-receipt right after Activate

  function openSheet(name) {
    clearError()
    setSheet(name)
  }

  // status: 'active' or 'failed'. started_at is set by the database
  // (trigger set_subscription_started_at), never by this page.
  async function handleDecision(status) {
    const ok = await decide(status)
    if (!ok) return // the error shows inside the sheet; it stays open

    let message = `Marked ${hero.donor_name}'s sign-up as failed.`
    if (status === 'active') {
      // Already active in the database: a receipt problem never undoes that.
      // The message says what happened; "Issue receipt" on this page can retry.
      setIssuing(true)
      message = approvalMessage(await issueReceipt('subscription', hero.id))
      setIssuing(false)
    }
    navigate(LIST, { replace: true, state: { message } })
  }

  const backLink = (
    <Link to={backTo} className="-mt-3 inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
      {backTo === LIST ? '← Back to Kids Heroes' : '← Back to donations'}
    </Link>
  )

  if (loading) {
    return (
      <div>
        {backLink}
        <p className="mt-3 max-w-[640px] rounded-[22px] bg-white p-5 text-muted">Loading Kids Hero…</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div>
        {backLink}
        <p role="alert" className="mt-3 max-w-[640px] rounded-[22px] bg-urgent-bg p-5 text-urgent-text" data-cy="hero-load-error">
          {loadError}
        </p>
      </div>
    )
  }

  const monthly = `${formatRM(hero.amount)} / month`
  const isPending = hero.status === 'pending'

  return (
    <div>
      {backLink}
      <h1 className="mt-1 font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">Check Kids Hero</h1>

      {!isPending && (
        <p className="mt-4 rounded-xl bg-accent px-4 py-3 text-brand" data-cy="hero-done">
          {doneText[hero.status] ?? 'This Kids Hero is no longer waiting.'}
          {hero.status === 'active' && hero.started_at && ` Since ${formatDate(hero.started_at)}.`}
        </p>
      )}

      <ReceiptColumns
        details={
          <dl className="rounded-[22px] bg-white shadow-[0_8px_24px_rgba(27,35,80,0.07)] px-5 py-1" data-cy="hero-details">
            <DetailRow label="Plan">{hero.subscription_tiers?.name ?? 'Kids Hero'}</DetailRow>
            <DetailRow label="Amount">{monthly}</DetailRow>
            <DetailRow label="Submitted">{formatDate(hero.created_at)}</DetailRow>
            <DetailRow label="Donor">{hero.donor_name}</DetailRow>
            <DetailRow label="Email">
              <a href={`mailto:${hero.donor_email}`} className="text-primary underline">
                {hero.donor_email}
              </a>
            </DetailRow>
            <DetailRow label="Phone">
              {hero.donor_phone ? (
                <a href={`tel:${hero.donor_phone.replace(/\s/g, '')}`} className="text-primary underline">
                  {hero.donor_phone}
                </a>
              ) : (
                <span className="font-normal text-muted">Not given</span>
              )}
            </DetailRow>
          </dl>
        }
        receipt={<ReceiptPreview path={hero.receipt_path} url={receiptUrl} error={receiptError} />}
      >
        {/* Expected = the monthly amount (the database makes it equal the tier amount) */}
        <SlipDetailsCard type="subscription" id={hero.id} expected={hero.amount} hasReceipt={!!hero.receipt_path} />

        {/* Official e-receipt: only once active */}
        {canHaveReceipt('subscription', hero.status) && (
          <EReceiptCard sourceType="subscription" id={hero.id} donorEmail={hero.donor_email} />
        )}

        {isPending && (
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => openSheet('activate')}
              className="min-h-12 rounded-full px-3 font-display font-semibold bg-primary text-white transition-colors hover:bg-brand"
              data-cy="hero-activate"
            >
              Activate
            </button>
            <button
              type="button"
              onClick={() => openSheet('fail')}
              className="min-h-12 rounded-full px-3 font-display font-semibold border-2 border-urgent-text bg-white text-urgent-text transition-colors hover:bg-urgent-bg"
              data-cy="hero-fail"
            >
              Mark failed
            </button>
          </div>
        )}
      </ReceiptColumns>

      {sheet === 'activate' && (
        <DecisionSheet
          title="Activate this Kids Hero?"
          actionLabel="Activate"
          busyLabel={issuing ? 'Sending receipt…' : 'Activating…'}
          busy={deciding || issuing}
          error={decisionError}
          onCancel={() => setSheet(null)}
          onConfirm={() => handleDecision('active')}
          cy="activate"
        >
          <dl>
            <DetailRow label="Donor">{hero.donor_name}</DetailRow>
            <DetailRow label="Amount">{monthly}</DetailRow>
          </dl>
          <p className="mt-4 rounded-xl bg-accent px-4 py-3 text-sm text-brand">
            {hero.donor_name.split(' ')[0]} will see the Kids Hero badge on their page, starting today.
          </p>
          <p className="mt-4 text-sm text-muted">Only activate once the first transfer appears in your bank statement.</p>
        </DecisionSheet>
      )}

      {sheet === 'fail' && (
        <DecisionSheet
          title="Mark this sign-up as failed?"
          actionLabel="Mark failed"
          busyLabel="Saving…"
          tone="danger"
          busy={deciding}
          error={decisionError}
          onCancel={() => setSheet(null)}
          onConfirm={() => handleDecision('failed')}
          cy="fail"
        >
          <p className="text-ink">
            {hero.donor_name}'s page will say the transfer couldn't be confirmed. They can sign up again.
          </p>
          <p className="mt-2 font-semibold text-urgent-text">This can't be undone.</p>
        </DecisionSheet>
      )}
    </div>
  )
}
