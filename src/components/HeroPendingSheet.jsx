import { useState } from 'react'
import { usePendingDecision } from '../hooks/usePendingDecision'
import { useReceiptLink } from '../hooks/useReceiptLink'
import { issueReceipt } from '../lib/receipts'
import { giftReceiptNote } from '../utils/eReceipt'
import { formatDate, formatRM } from '../utils/format'
import BottomSheet from './BottomSheet'
import DetailRow from './DetailRow'
import ReceiptPreview from './ReceiptPreview'

const BUTTON = 'min-h-12 rounded-full px-3 font-display font-semibold transition-colors disabled:opacity-60'

// Admin: a monthly receipt waiting to be checked, with Confirm and Reject.
// row: from get_hero_month. onDone(message): saved. onClose: closed without saving.
export default function HeroPendingSheet({ row, month, onDone, onClose }) {
  const link = useReceiptLink(row.receipt_path)
  const { decide, deciding, decisionError } = usePendingDecision('hero_payments', row.payment_id)
  const [chosen, setChosen] = useState(null) // which button is saving
  const [issuing, setIssuing] = useState(false) // confirmed; now making the e-receipt
  const busy = deciding || issuing

  async function handle(status) {
    setChosen(status)
    if (!(await decide(status))) return // the error shows below; the pop-up stays open
    if (status === 'rejected') {
      onDone(`Rejected ${row.donor_name}'s ${month} receipt. They can send another one this month.`)
      return
    }
    // Already paid in the database: an e-receipt problem never undoes that
    setIssuing(true)
    const result = await issueReceipt('hero_payment', row.payment_id)
    onDone(`Confirmed ${row.donor_name}'s ${month} gift. ${giftReceiptNote(result)}`)
  }

  // While saving, ignore taps on the dark background / Close
  const close = () => {
    if (!busy) onClose()
  }

  return (
    <BottomSheet title="Check this receipt" onClose={close}>
      <dl>
        <DetailRow label="Donor">{row.donor_name}</DetailRow>
        <DetailRow label="Gift for">{month}</DetailRow>
        <DetailRow label="Amount">{formatRM(row.amount)}</DetailRow>
        <DetailRow label="Sent">{formatDate(row.submitted_at)}</DetailRow>
      </dl>

      <div className="mt-4">
        {link.loading ? (
          <p className="rounded-[22px] bg-white p-5 text-muted">Loading receipt…</p>
        ) : (
          <ReceiptPreview path={row.receipt_path} url={link.url} error={link.error} />
        )}
      </div>

      <p className="mt-4 text-sm text-muted">
        Only confirm once the transfer appears in your bank statement. This can't be undone.
      </p>

      {decisionError && (
        <p role="alert" className="mt-4 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="decision-error">
          {decisionError}
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handle('paid')}
          disabled={busy}
          className={`${BUTTON} bg-primary text-white hover:bg-brand`}
          data-cy="hero-payment-confirm"
        >
          {issuing ? 'Issuing receipt…' : deciding && chosen === 'paid' ? 'Confirming…' : 'Confirm'}
        </button>
        <button
          type="button"
          onClick={() => handle('rejected')}
          disabled={busy}
          className={`${BUTTON} border-2 border-urgent-text bg-white text-urgent-text hover:bg-urgent-bg`}
          data-cy="hero-payment-reject"
        >
          {deciding && chosen === 'rejected' ? 'Rejecting…' : 'Reject'}
        </button>
      </div>
    </BottomSheet>
  )
}
