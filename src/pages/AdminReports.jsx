import { Link, useSearchParams } from 'react-router-dom'
import DetailRow from '../components/DetailRow'
import ExpenseBars from '../components/ExpenseBars'
import ExpenseMonthPicker from '../components/ExpenseMonthPicker'
import ReportTotals from '../components/ReportTotals'
import { useMonthlyReport } from '../hooks/useMonthlyReport'
import { useReportPdf } from '../hooks/useReportPdf'
import { readExpenseMonth } from '../utils/expense'
import { formatRM } from '../utils/format'
import { currentMonth, monthName } from '../utils/heroMonths'
import { DONATION_TYPES, reportWarnings } from '../utils/report'

const CARD = 'min-w-0 rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8'
const SECTION_TITLE = 'font-display text-xl font-bold tracking-[-0.02em] text-brand'

// Admin: donations received against expenses, one month at a time (US05).
// The month lives in the address (?month=2026-11-01).
export default function AdminReports() {
  const [searchParams, setSearchParams] = useSearchParams()
  const period = readExpenseMonth(searchParams.get('month'))
  const { report, loading, error, reload } = useMonthlyReport(period)
  const pdf = useReportPdf()
  const isCurrent = period === currentMonth()

  function showMonth(next) {
    setSearchParams(next === currentMonth() ? {} : { month: next }, { replace: true })
  }

  return (
    <div>
      <Link
        to={isCurrent ? '/admin/expenses' : `/admin/expenses?month=${period}`}
        className="-mt-3 inline-flex min-h-11 items-center font-semibold text-primary hover:underline"
      >
        ← Back to expenses
      </Link>
      <h1 className="mt-1 font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">
        Monthly report
      </h1>
      <p className="mt-2 text-muted lg:text-[17px]">Donations received through CareLink compared with confirmed expenses.</p>

      <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between lg:mt-6">
        <ExpenseMonthPicker period={period} onChange={showMonth} />
        <button
          type="button"
          onClick={() => pdf.download(period)}
          disabled={pdf.downloading || !report}
          className="min-h-12 rounded-full bg-primary px-6 font-display font-semibold text-white transition-colors hover:bg-brand disabled:opacity-60"
          data-cy="report-download"
        >
          {pdf.downloading ? 'Making PDF…' : 'Download PDF'}
        </button>
      </div>
      {pdf.error && (
        <p role="alert" className="mt-4 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="report-pdf-error">
          {pdf.error}
        </p>
      )}

      {loading && <p className="mt-5 max-w-[640px] rounded-[22px] bg-white p-5 text-muted">Loading report…</p>}

      {error && (
        <div className="mt-5 max-w-[640px] rounded-[22px] bg-urgent-bg p-5" role="alert" data-cy="report-error">
          <p className="text-urgent-text">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text"
          >
            Try again
          </button>
        </div>
      )}

      {report && (
        <div className="mt-5 space-y-5">
          <h2 className={SECTION_TITLE} data-cy="report-month">
            {monthName(period)}
            {report.is_current && (
              <span className="ml-2 inline-block rounded-full bg-white px-3 py-1 align-middle font-sans text-sm font-semibold tracking-normal">
                Month to date
              </span>
            )}
          </h2>

          <ReportTotals report={report} />
          <p className="text-muted" data-cy="report-scope">
            Donations the home received outside CareLink are not included.
          </p>

          {reportWarnings(report).map(({ id, text }) => (
            <p key={id} className="rounded-xl bg-needed-bg px-4 py-3 text-needed-text" data-cy={`report-warning-${id}`}>
              ! {text}
            </p>
          ))}

          <div className="grid items-start gap-5 lg:grid-cols-2">
            <section className={CARD}>
              <h3 className={SECTION_TITLE}>CareLink donations by type</h3>
              <dl className="mt-2">
                {DONATION_TYPES.map(({ id, label }) => (
                  <DetailRow key={id} label={label}>
                    <span className="whitespace-nowrap tabular-nums" data-cy={`report-${id}`}>
                      {formatRM(report.donations[id])}
                    </span>
                  </DetailRow>
                ))}
              </dl>
              <p className="mt-3 text-sm text-muted">Counted from the e-receipts issued this month.</p>
            </section>

            <section className={CARD}>
              <h3 className={SECTION_TITLE}>Expenses by category</h3>
              {report.expenses_total === 0 ? (
                <p className="mt-3 text-muted" data-cy="report-no-expenses">
                  No confirmed expenses this month
                </p>
              ) : (
                <div className="mt-4">
                  <ExpenseBars expenses={report.expenses} />
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
