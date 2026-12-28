import DetailRow from './DetailRow'
import { useEReceipt } from '../hooks/useEReceipt'
import { formatDate } from '../utils/format'
import { sentTimesText } from '../utils/eReceipt'

const CHIPS = {
  sent: { label: 'Sent', className: 'bg-green-100 text-green-800' },
  failed: { label: 'Failed', className: 'bg-urgent-bg text-urgent-text' },
  pending: { label: 'Pending', className: 'bg-needed-bg text-needed-text' },
}

const BUTTON =
  'flex min-h-11 items-center justify-center gap-2 rounded-full px-3 font-display text-[15px] font-semibold transition-colors disabled:opacity-40'
const OUTLINE = `${BUTTON} border-2 border-primary bg-white text-primary hover:bg-accent`
const FILLED = `${BUTTON} bg-primary text-white hover:bg-brand`

function Spinner() {
  return <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
}

// Admin: the official e-receipt of a confirmed / redirected pledge, an
// active Kids Hero or a paid monthly gift. Only render it for those statuses (see canHaveReceipt).
// sourceType: 'pledge' | 'subscription' | 'hero_payment'. id: the row id.
// donorEmail: shown in the "Resend?" question if the receipt row has none.
export default function EReceiptCard({ sourceType, id, donorEmail }) {
  const { receipt, loading, error, reload, running, actionError, actionNote, issue, resend, viewPdf } = useEReceipt(
    sourceType,
    id
  )
  const busy = running !== null

  function handleResend() {
    const email = receipt?.donor_email ?? donorEmail ?? 'the donor'
    if (window.confirm(`Email this receipt to ${email} again?`)) resend()
  }

  let body
  if (loading && !receipt) {
    body = <p className="text-sm text-muted">Loading…</p>
  } else if (error) {
    body = (
      <div role="alert" data-cy="ereceipt-load-error">
        <p className="text-sm text-urgent-text">{error}</p>
        <button
          type="button"
          onClick={reload}
          className="mt-2 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text"
        >
          Try again
        </button>
      </div>
    )
  } else if (!receipt) {
    body = (
      <>
        <p className="text-sm text-muted" data-cy="ereceipt-none">
          No receipt yet
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button type="button" onClick={issue} disabled={busy} className={FILLED} data-cy="ereceipt-issue">
            {running === 'issue' && <Spinner />}
            {running === 'issue' ? 'Issuing…' : 'Issue receipt'}
          </button>
        </div>
      </>
    )
  } else {
    const chip = CHIPS[receipt.email_status] ?? CHIPS.pending
    body = (
      <>
        <dl data-cy="ereceipt-values">
          <DetailRow label="Receipt no.">
            <span data-cy="ereceipt-no">{receipt.receipt_no}</span>
          </DetailRow>
          <DetailRow label="Issued">{formatDate(receipt.issued_at)}</DetailRow>
          <DetailRow label="Email">
            <span className="flex flex-wrap items-center justify-end gap-2">
              <span
                className={`whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${chip.className}`}
                data-cy={`ereceipt-status-${receipt.email_status}`}
              >
                {chip.label}
              </span>
              <span className="font-normal text-muted" data-cy="ereceipt-sent-count">
                {sentTimesText(receipt.sent_count)}
              </span>
            </span>
          </DetailRow>
        </dl>

        {receipt.email_status === 'failed' && (
          <div className="mt-3 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="ereceipt-failed">
            <p className="font-semibold">The email didn't go out. Press Resend to try again.</p>
            {receipt.email_error && <p className="mt-1 break-words">Reason: {receipt.email_error}</p>}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={viewPdf}
            disabled={busy || !receipt.pdf_path}
            className={OUTLINE}
            data-cy="ereceipt-view"
          >
            {running === 'view' && <Spinner />}
            {running === 'view' ? 'Opening…' : 'View PDF'}
          </button>
          <button type="button" onClick={handleResend} disabled={busy} className={OUTLINE} data-cy="ereceipt-resend">
            {running === 'resend' && <Spinner />}
            {running === 'resend' ? 'Sending…' : 'Resend'}
          </button>
        </div>
      </>
    )
  }

  return (
    <section className="rounded-[22px] bg-white shadow-[0_8px_24px_rgba(27,35,80,0.07)] p-5" aria-labelledby="ereceipt-title" data-cy="ereceipt-card">
      <h2 id="ereceipt-title" className="mb-2 font-display text-xl font-bold tracking-[-0.02em] text-brand">
        Official receipt
      </h2>

      {body}

      {actionNote && !actionError && (
        <p role="status" className="mt-3 text-sm text-brand" data-cy="ereceipt-note">
          {actionNote}
        </p>
      )}
      {actionError && (
        <p role="alert" className="mt-3 text-sm text-urgent-text" data-cy="ereceipt-action-error">
          {actionError}
        </p>
      )}
    </section>
  )
}
