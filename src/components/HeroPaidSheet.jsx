import { formatDate, formatRM } from '../utils/format'
import BottomSheet from './BottomSheet'
import DetailRow from './DetailRow'
import EReceiptCard from './EReceiptCard'

const SOURCES = { signup: 'Sign-up transfer', donor: 'Receipt from the donor', admin: 'Marked by an admin' }

// Admin: a paid month, with its official e-receipt.
// The sign-up month uses the e-receipt made at activation (US04); every other month has its own.
export default function HeroPaidSheet({ row, month, onClose }) {
  const isSignup = row.payment_source === 'signup'

  return (
    <BottomSheet title={`${month} gift`} onClose={onClose}>
      <dl className="mb-4">
        <DetailRow label="Donor">{row.donor_name}</DetailRow>
        <DetailRow label="Amount">{formatRM(row.amount)}</DetailRow>
        <DetailRow label="Paid by">{SOURCES[row.payment_source] ?? 'Unknown'}</DetailRow>
        {row.decided_at && <DetailRow label="Confirmed">{formatDate(row.decided_at)}</DetailRow>}
      </dl>
      <EReceiptCard
        sourceType={isSignup ? 'subscription' : 'hero_payment'}
        id={isSignup ? row.subscription_id : row.payment_id}
        donorEmail={row.donor_email}
      />
    </BottomSheet>
  )
}
