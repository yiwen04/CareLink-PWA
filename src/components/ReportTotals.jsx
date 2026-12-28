import { formatRM } from '../utils/format'
import { formatDifference } from '../utils/report'

// The three main numbers of a month
export default function ReportTotals({ report }) {
  const totals = [
    { label: 'Donations received through CareLink', value: formatRM(report.donations_total), cy: 'report-donations' },
    { label: 'Expenses', value: formatRM(report.expenses_total), cy: 'report-expenses' },
    { label: 'CareLink donations minus expenses', value: formatDifference(report.difference), cy: 'report-difference' },
  ]

  return (
    <dl className="grid gap-3 rounded-[28px] bg-brand p-5 text-white md:grid-cols-3 md:gap-6 md:p-8">
      {totals.map(({ label, value, cy }) => (
        <div key={cy} className="flex items-baseline justify-between gap-3 md:block">
          <dt className="text-accent">{label}</dt>
          <dd
            className="whitespace-nowrap font-display text-xl font-extrabold tracking-[-0.02em] md:mt-1 md:text-[26px] xl:text-[32px]"
            data-cy={cy}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
