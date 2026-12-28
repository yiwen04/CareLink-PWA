import { monthStatusChip } from '../utils/heroMonths'

// Chip colours, the same pills as DonationCard
const TONES = {
  pending: 'bg-needed-bg text-needed-text',
  good: 'bg-green-100 text-green-800',
  bad: 'bg-urgent-bg text-urgent-text',
  info: 'bg-accent text-brand',
}

// "Paid", "Pending", … for one month of a Kids Hero (donor page and admin list)
export default function MonthStatusChip({ status, cy }) {
  const { label, tone } = monthStatusChip(status)
  return (
    <span className={`inline-block shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${TONES[tone]}`} data-cy={cy}>
      {label}
    </span>
  )
}
