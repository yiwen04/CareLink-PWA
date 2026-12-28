import { formatRM } from '../utils/format'
import { monthAction, monthReceipt, reminderText } from '../utils/heroMonthList'
import AdminTable from './AdminTable'
import MonthStatusChip from './MonthStatusChip'
import ReceiptChip from './ReceiptChip'

const COLUMNS = [
  { label: 'Donor' },
  { label: 'Amount', align: 'right' },
  { label: 'Status' },
  { label: 'E-receipt' },
  { label: 'Action', hidden: true },
]

// Every hero in one month, as a table (computer). Same details as the HeroMonthRow cards.
export default function HeroMonthTable({ rows, month, onOpen }) {
  return (
    <AdminTable caption={`Kids Heroes gifts for ${month}`} columns={COLUMNS} cy="hero-month-table">
      {rows.map((row) => {
        const reminder = reminderText(row)
        const receipt = monthReceipt(row)
        return (
          <tr key={row.subscription_id} data-cy="hero-month-table-row">
            <th scope="row" className="font-semibold wrap-anywhere">
              {row.donor_name}
              <p className="mt-0.5 text-sm font-normal text-muted">{row.donor_email}</p>
            </th>
            <td className="whitespace-nowrap text-right font-semibold tabular-nums">{formatRM(row.amount)}</td>
            <td>
              <MonthStatusChip status={row.month_status} />
              {reminder && <p className="mt-1 whitespace-nowrap text-sm text-muted">{reminder}</p>}
            </td>
            <td>
              {row.month_status === 'paid' ? <ReceiptChip receipt={receipt} /> : <span className="text-muted">—</span>}
              {receipt && <p className="mt-1 whitespace-nowrap text-sm text-muted">{receipt.receipt_no}</p>}
            </td>
            <td className="text-right">
              <button
                type="button"
                onClick={() => onOpen(row)}
                aria-label={`${monthAction(row.month_status)}: ${row.donor_name}`}
                className="-my-2.5 min-h-11 whitespace-nowrap font-semibold text-primary underline hover:text-brand"
                data-cy="hero-month-table-open"
              >
                {monthAction(row.month_status)}
              </button>
            </td>
          </tr>
        )
      })}
    </AdminTable>
  )
}
