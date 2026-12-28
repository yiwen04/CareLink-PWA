import { useState } from 'react'
import { useMarkHeroPaid } from '../hooks/useMarkHeroPaid'
import { issueReceipt } from '../lib/receipts'
import { giftReceiptNote } from '../utils/eReceipt'
import { formatRM } from '../utils/format'
import DecisionSheet from './DecisionSheet'
import DetailRow from './DetailRow'

// Admin: "Are you sure?" before recording a month as paid without a receipt.
// row: from get_hero_month. period: "2027-01-01". month: "January 2027".
export default function HeroMarkPaidSheet({ row, period, month, onDone, onClose }) {
  const { markPaid, saving, error } = useMarkHeroPaid(row.subscription_id, period)
  const [issuing, setIssuing] = useState(false) // saved; now making the e-receipt

  async function handleConfirm() {
    const paymentId = await markPaid()
    if (!paymentId) return // the error shows in the pop-up, which stays open
    // Already paid in the database: an e-receipt problem never undoes that
    setIssuing(true)
    const result = await issueReceipt('hero_payment', paymentId)
    onDone(`Marked ${row.donor_name}'s ${month} gift as paid. ${giftReceiptNote(result)}`)
  }

  return (
    <DecisionSheet
      title="Mark this month as paid?"
      actionLabel="Mark as paid"
      busyLabel={issuing ? 'Issuing receipt…' : 'Saving…'}
      busy={saving || issuing}
      error={error}
      onCancel={onClose}
      onConfirm={handleConfirm}
      cy="mark-paid"
    >
      <dl>
        <DetailRow label="Donor">{row.donor_name}</DetailRow>
        <DetailRow label="Gift for">{month}</DetailRow>
        <DetailRow label="Amount">{formatRM(row.amount)}</DetailRow>
      </dl>
      <p className="mt-4 text-sm text-muted">
        Only do this once the transfer appears in your bank statement. This can't be undone.
      </p>
    </DecisionSheet>
  )
}
