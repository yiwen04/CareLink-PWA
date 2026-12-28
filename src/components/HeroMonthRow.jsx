import { formatRM } from '../utils/format'
import { monthAction, monthReceipt, reminderText } from '../utils/heroMonthList'
import MonthStatusChip from './MonthStatusChip'
import ReceiptChip from './ReceiptChip'

// One hero in one month (phone and tablet; a computer shows HeroMonthTable).
// row: from get_hero_month. onOpen(row): open the pop-up for this row.
export default function HeroMonthRow({ row, onOpen }) {
  const reminder = reminderText(row)
  const receipt = monthReceipt(row)

  return (
    <article className="rounded-[22px] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(27,35,80,0.07)]" data-cy="hero-month-row">
      <div className="flex justify-between gap-3 text-[17px] font-semibold">
        <h2 className="min-w-0 truncate">{row.donor_name}</h2>
        <p className="shrink-0">{formatRM(row.amount)}</p>
      </div>
      <p className="mt-0.5 truncate text-[15px] text-muted">{row.donor_email}</p>
      {receipt && <p className="mt-0.5 text-sm text-muted">{receipt.receipt_no}</p>}
      {reminder && <p className="mt-0.5 text-sm text-muted">{reminder}</p>}
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <MonthStatusChip status={row.month_status} />
          {row.month_status === 'paid' && <ReceiptChip receipt={receipt} />}
        </div>
        <button
          type="button"
          onClick={() => onOpen(row)}
          aria-label={`${monthAction(row.month_status)}: ${row.donor_name}`}
          className="-mr-2 min-h-11 shrink-0 px-2 font-semibold text-primary underline hover:text-brand"
          data-cy="hero-month-open"
        >
          {monthAction(row.month_status)}
        </button>
      </div>
    </article>
  )
}
