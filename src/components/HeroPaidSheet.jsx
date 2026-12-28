import { formatDate, formatRM } from '../utils/format'
import BottomSheet from './BottomSheet'
import DetailRow from './DetailRow'
import EReceiptCard from './EReceiptCard'

const SOURCES = { signup: 'Sign-up transfer', donor: 'Receipt from the donor', admin: 'Marked by an admin' }

// Admin: a paid month, with its official e-receipt.
// The sign-up month uses the e-receipt made at activation (US04).
export default function HeroPaidSheet({ row, month, onClose }) {
  return (
    <BottomSheet title={`${month} gift`} onClose={onClose}>
      <dl className="mb-4">
        <DetailRow label="Donor">{row.donor_name}</DetailRow>
        <DetailRow label="Amount">{formatRM(row.amount)}</DetailRow>
        <DetailRow label="Paid by">{SOURCES[row.payment_source] ?? 'Unknown'}</DetailRow>
        {row.decided_at && <DetailRow label="Confirmed">{formatDate(row.decided_at)}</DetailRow>}
      </dl>
      {row.payment_source === 'signup' ? (
        <EReceiptCard sourceType="subscription" id={row.subscription_id} donorEmail={row.donor_email} />
      ) : (
        // US10 build step 5 replaces this with an EReceiptCard for 'hero_payment'
        <p className="rounded-[22px] bg-white p-5 text-muted" data-cy="hero-paid-no-receipt">
          No receipt yet
        </p>
      )}
    </BottomSheet>
  )
}
