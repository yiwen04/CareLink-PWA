import { Link } from 'react-router-dom'
import { formatRM } from '../utils/format'
import { formatSlipDate } from '../utils/slip'
import AdminTable from './AdminTable'
import ExpenseStatusChip from './ExpenseStatusChip'

const COLUMNS = [
  { label: 'Vendor' },
  { label: 'Date' },
  { label: 'Category' },
  { label: 'Total', align: 'right' },
  { label: 'Status' },
  { label: 'Action', hidden: true },
]

// Expenses as a table (computer). Same details as the ExpenseRow cards.
export default function ExpenseTable({ expenses, caption }) {
  return (
    <AdminTable caption={caption} columns={COLUMNS} cy="expense-table">
      {expenses.map((expense) => {
        const vendor = expense.vendor ?? 'No vendor yet'
        return (
          <tr key={expense.id} data-cy="expense-table-row">
            <th scope="row" className="font-semibold wrap-anywhere">
              {vendor}
            </th>
            <td className="whitespace-nowrap tabular-nums">{formatSlipDate(expense.expense_date) ?? '—'}</td>
            <td>{expense.category ?? '—'}</td>
            <td className="whitespace-nowrap text-right font-semibold tabular-nums">
              {expense.total != null ? formatRM(expense.total) : '—'}
            </td>
            <td>
              <ExpenseStatusChip status={expense.status} />
            </td>
            <td className="text-right">
              <Link
                to={`/admin/expenses/${expense.id}`}
                aria-label={`${expense.status === 'draft' ? 'Check' : 'Open'}: ${vendor}`}
                className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-primary underline hover:text-brand"
                data-cy="expense-table-open"
              >
                {expense.status === 'draft' ? 'Check' : 'Open'}
              </Link>
            </td>
          </tr>
        )
      })}
    </AdminTable>
  )
}
