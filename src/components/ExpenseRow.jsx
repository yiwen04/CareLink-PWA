import { Link } from 'react-router-dom'
import { formatRM } from '../utils/format'
import { formatSlipDate } from '../utils/slip'
import ExpenseStatusChip from './ExpenseStatusChip'

// One expense (phone and tablet; a computer shows ExpenseTable)
export default function ExpenseRow({ expense }) {
  const vendor = expense.vendor ?? 'No vendor yet'
  return (
    <article className="rounded-[22px] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(27,35,80,0.07)]" data-cy="expense-row">
      <div className="flex justify-between gap-3 text-[17px] font-semibold">
        <h2 className="min-w-0 truncate">{vendor}</h2>
        <p className="shrink-0">{expense.total != null ? formatRM(expense.total) : 'No total'}</p>
      </div>
      <p className="mt-0.5 text-[15px] text-muted">
        {formatSlipDate(expense.expense_date) ?? 'No date'} · {expense.category ?? 'No category'}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <ExpenseStatusChip status={expense.status} />
        <Link
          to={`/admin/expenses/${expense.id}`}
          aria-label={`${expense.status === 'draft' ? 'Check' : 'Open'}: ${vendor}`}
          className="-mr-2 inline-flex min-h-11 items-center px-2 font-semibold text-primary underline hover:text-brand"
          data-cy="expense-open"
        >
          {expense.status === 'draft' ? 'Check' : 'Open'}
        </Link>
      </div>
    </article>
  )
}
