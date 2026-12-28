import { useOldestExpense } from '../hooks/useOldestExpense'
import { expenseMonths } from '../utils/expense'
import { monthName } from '../utils/heroMonths'

// Month picker of the Expenses and Reports pages: back to the oldest expense
export default function ExpenseMonthPicker({ period, onChange }) {
  const oldest = useOldestExpense()

  return (
    <div>
      <label htmlFor="expense-month" className="mb-2 block font-semibold text-ink">
        Month
      </label>
      <select
        id="expense-month"
        value={period}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-12 w-full rounded-[14px] border border-line bg-white px-4 text-ink md:w-60"
        data-cy="expense-month-picker"
      >
        {expenseMonths(oldest, period).map((m) => (
          <option key={m} value={m}>
            {monthName(m)}
          </option>
        ))}
      </select>
    </div>
  )
}
