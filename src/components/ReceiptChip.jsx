import { receiptChipKind } from '../utils/recentDonations'

const CHIPS = {
  sent: { label: '✓ Receipt sent', className: 'bg-green-100 text-green-800' },
  failed: { label: '! Email failed', className: 'bg-urgent-bg text-urgent-text' },
  pending: { label: 'Receipt pending', className: 'bg-needed-bg text-needed-text' },
  none: { label: 'No receipt', className: 'bg-accent text-brand' },
}

// Small e-receipt status chip on the "Recent" tab. receipt: from receiptOf(row), or null.
export default function ReceiptChip({ receipt }) {
  const kind = receiptChipKind(receipt)
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${CHIPS[kind].className}`}
      data-cy={`recent-receipt-${kind}`}
    >
      {CHIPS[kind].label}
    </span>
  )
}
