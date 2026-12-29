import { monthName } from '../utils/heroMonths'
import { reportSlices } from '../utils/report'
import ExpenseDonut from './ExpenseDonut'
import PartError from './PartError'

// Admin Overview: the expense donut, from the month's report. Props: from useMonthlyReport(),
// plus period, the month as "2026-12-01".
export default function OverviewExpenses({ period, report, loading, error, reload }) {
  const slices = report ? reportSlices(report) : []
  const title = `Where the money went, ${monthName(period)}`

  if (slices.length > 0) {
    return <ExpenseDonut title={title} slices={slices} total={report.expenses_total} className="" />
  }

  return (
    <section className="glass rounded-[22px] p-5 md:p-6" data-cy="overview-expenses">
      <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-brand">{title}</h2>
      {loading && <p className="mt-3 text-muted">Loading…</p>}
      {error && <PartError message={error} onRetry={reload} cy="overview-expenses-error" />}
      {report && <p className="mt-3 text-muted">No confirmed expenses for {monthName(period)} yet.</p>}
    </section>
  )
}
