import { Link, useSearchParams } from 'react-router-dom'
import ExpenseDonut from '../components/ExpenseDonut'
import ExpenseMonthPicker from '../components/ExpenseMonthPicker'
import ExpenseRow from '../components/ExpenseRow'
import ExpenseTable from '../components/ExpenseTable'
import PendingList from '../components/PendingList'
import { useExpenses } from '../hooks/useExpenses'
import { useFlashMessage } from '../hooks/useFlashMessage'
import { categoryTotals, confirmedTotal, readExpenseMonth } from '../utils/expense'
import { currentMonth, monthName } from '../utils/heroMonths'

const BUTTON =
  'inline-flex min-h-12 items-center justify-center rounded-full px-5 font-display font-semibold transition-colors'

// Admin: expenses by month, and every draft (US05).
// The month and tab live in the address (?month=2026-12-01&tab=drafts),
// so Back and refresh keep them.
export default function AdminExpenses() {
  const [searchParams, setSearchParams] = useSearchParams()
  const period = readExpenseMonth(searchParams.get('month'))
  const tab = searchParams.get('tab') === 'drafts' ? 'drafts' : 'month'
  const month = monthName(period)

  const { expenses, drafts, loading, error, reload } = useExpenses(period)
  const [flash, setFlash] = useFlashMessage() // e.g. "Confirmed “Kedai Contoh”."
  const shown = tab === 'drafts' ? drafts : expenses
  const slices = categoryTotals(expenses)

  function show(nextPeriod, nextTab) {
    setFlash(null)
    const params = {}
    if (nextPeriod !== currentMonth()) params.month = nextPeriod
    if (nextTab === 'drafts') params.tab = 'drafts'
    setSearchParams(params, { replace: true }) // doesn't fill up the Back history
  }

  const tabs = [
    { id: 'month', label: 'By month' },
    { id: 'drafts', label: 'Drafts', count: drafts.length },
  ]

  return (
    <div>
      <div className="lg:flex lg:items-end lg:justify-between lg:gap-6">
        <div>
          <h1 className="font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">
            Expenses
          </h1>
          <p className="mt-2 text-muted lg:text-[17px]">Add receipts, check what AI read, and confirm them.</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:mt-0 lg:flex lg:shrink-0">
          <Link
            to="/admin/expenses/new"
            className={`${BUTTON} bg-primary text-white hover:bg-brand`}
            data-cy="expense-add"
          >
            Add expense
          </Link>
          <Link
            to={period === currentMonth() ? '/admin/reports' : `/admin/reports?month=${period}`}
            className={`${BUTTON} border-2 border-primary text-primary hover:bg-accent`}
            data-cy="expense-reports"
          >
            Monthly report
          </Link>
        </div>
      </div>

      {flash && (
        <p role="status" className="mt-4 rounded-xl bg-green-100 px-4 py-3 text-sm text-green-800" data-cy="expenses-flash">
          {flash}
        </p>
      )}

      <div role="group" aria-label="Show" className="mt-5 flex flex-wrap gap-2">
        {tabs.map(({ id, label, count }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => show(period, id)}
            className={`min-h-11 rounded-full border px-4 text-[15px] font-semibold transition-colors ${
              tab === id ? 'border-primary bg-primary text-white' : 'border-line bg-white text-brand hover:bg-accent'
            }`}
            data-cy={`expense-tab-${id}`}
          >
            {label}
            {count > 0 && <span className="ml-1.5 tabular-nums">{count}</span>}
          </button>
        ))}
      </div>

      {tab === 'month' && (
        <div className="mt-4">
          <ExpenseMonthPicker period={period} onChange={(m) => show(m, tab)} />
        </div>
      )}

      {/* While loading or after an error, PendingList below says so */}
      {tab === 'month' &&
        !loading &&
        !error &&
        (slices.length > 0 ? (
          <ExpenseDonut
            title={`Where the money went, ${month}`}
            slices={slices}
            total={confirmedTotal(expenses)}
          />
        ) : (
          <p className="glass mt-5 rounded-[22px] p-5 text-muted md:p-6 lg:max-w-3xl" data-cy="expense-donut-empty">
            No confirmed expenses for {month} yet.
          </p>
        ))}

      <PendingList
        items={shown}
        loading={loading}
        error={error}
        reload={reload}
        emptyTitle={tab === 'drafts' ? 'No drafts' : `No expenses for ${month}`}
        emptyText={
          tab === 'drafts' ? 'Expenses you have not confirmed yet appear here.' : 'Press “Add expense” to upload a receipt.'
        }
        renderItem={(expense) => <ExpenseRow expense={expense} />}
        table={
          <ExpenseTable expenses={shown} caption={tab === 'drafts' ? 'Draft expenses' : `Expenses for ${month}`} />
        }
        cy="expenses"
      />
    </div>
  )
}
