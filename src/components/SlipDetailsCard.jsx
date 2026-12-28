import { useState } from 'react'
import DetailRow from './DetailRow'
import SlipEditForm from './SlipEditForm'
import SlipMatchBadge from './SlipMatchBadge'
import { useSlip } from '../hooks/useSlip'
import { formatRM } from '../utils/format'
import { formatSlipDate } from '../utils/slip'

// Admin: what the AI read from the transfer slip, under the receipt preview.
// Only a helper: Confirm / Decline never depend on it.
// type: 'pledge' | 'subscription'. id: the row id.
// expected: the amount we expect (pledge total or monthly amount), or null.
// hasReceipt: false → nothing to read, so no "Read again".
export default function SlipDetailsCard({ type, id, expected, hasReceipt }) {
  const { slip, loading, error, reading, timedOut, actionError, readAgain, save, saving, reload } = useSlip(type, id)
  const [editing, setEditing] = useState(false)

  async function handleSave(row) {
    if (await save(row)) setEditing(false)
  }

  const missing = <span className="font-normal text-muted">Not found</span>
  const status = slip?.slip_read_status
  const busy = reading || saving

  let body
  if (loading) {
    body = <p className="text-sm text-muted">Loading…</p>
  } else if (error) {
    body = (
      <div role="alert" data-cy="slip-load-error">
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
  } else if (editing) {
    body = <SlipEditForm slip={slip} saving={saving} onSave={handleSave} onCancel={() => setEditing(false)} />
  } else if (reading) {
    body = (
      <p role="status" className="flex items-center gap-2 text-sm text-muted" data-cy="slip-reading">
        <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Reading slip…
      </p>
    )
  } else if (status === 'done') {
    body = (
      <>
        <dl data-cy="slip-values">
          <DetailRow label="Amount">{slip.slip_amount != null ? formatRM(slip.slip_amount) : missing}</DetailRow>
          <DetailRow label="Date">{formatSlipDate(slip.slip_date) ?? missing}</DetailRow>
          <DetailRow label="Reference">{slip.slip_reference ?? missing}</DetailRow>
          <DetailRow label="Bank">{slip.slip_bank ?? missing}</DetailRow>
        </dl>
        <SlipMatchBadge slipAmount={slip.slip_amount} expected={expected} />
      </>
    )
  } else if (status === 'failed') {
    body = (
      <div className="rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="slip-failed">
        <p className="font-semibold">Couldn't read this slip – please check it manually.</p>
        {slip.slip_read_error && <p className="mt-1 break-words">Reason: {slip.slip_read_error}</p>}
      </div>
    )
  } else if (status === 'pending' && timedOut) {
    body = (
      <p className="text-sm text-muted" data-cy="slip-slow">
        Still not read. Try "Read again", or check the receipt yourself.
      </p>
    )
  } else {
    body = (
      <p className="text-sm text-muted" data-cy="slip-none">
        No slip read yet.
      </p>
    )
  }

  const showActions = !loading && !error && !editing && !reading

  return (
    <section className="rounded-[22px] bg-white shadow-[0_8px_24px_rgba(27,35,80,0.07)] p-5" aria-labelledby="slip-title" data-cy="slip-card">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="slip-title" className="font-display text-xl font-bold tracking-[-0.02em] text-brand">
          Slip details (AI)
        </h2>
        {slip?.slip_corrected && (
          <span className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-brand" data-cy="slip-corrected">
            Edited by admin
          </span>
        )}
      </div>

      {body}

      {actionError && (
        <p role="alert" className="mt-3 text-sm text-urgent-text" data-cy="slip-action-error">
          {actionError}
        </p>
      )}

      {showActions && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {hasReceipt && (
            <button
              type="button"
              onClick={readAgain}
              disabled={busy}
              className="min-h-11 rounded-full border-2 border-primary bg-white px-3 font-display text-[15px] font-semibold text-primary transition-colors hover:bg-accent disabled:opacity-40"
              data-cy="slip-read-again"
            >
              Read again
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={busy}
            className={`min-h-11 rounded-full border-2 border-primary bg-white px-3 font-display text-[15px] font-semibold text-primary transition-colors hover:bg-accent disabled:opacity-40 ${
              hasReceipt ? '' : 'col-span-2'
            }`}
            data-cy="slip-edit"
          >
            Edit
          </button>
        </div>
      )}
    </section>
  )
}
