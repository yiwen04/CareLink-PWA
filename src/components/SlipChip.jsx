import { slipChip } from '../utils/slip'

const CHIPS = {
  match: { label: '✓ Match', className: 'bg-green-100 text-green-800' },
  mismatch: { label: '! Mismatch', className: 'bg-urgent-bg text-urgent-text' },
  read: { label: 'Read', className: 'bg-accent text-brand' }, // read, but no price to compare with
  unread: { label: 'Not read', className: 'bg-needed-bg text-needed-text' },
}

// Small slip status chip for a card on "Donations waiting".
// row: has slip_read_status + slip_amount. expected: amount to compare with, or null.
export default function SlipChip({ row, expected }) {
  const kind = slipChip(row, expected)
  const chip = CHIPS[kind]
  return (
    <span className={`whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${chip.className}`} data-cy={`slip-chip-${kind}`}>
      {chip.label}
    </span>
  )
}
