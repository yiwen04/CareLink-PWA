import { formatRM } from '../utils/format'
import { confirmedPledges, DONATION_TYPES, reportWarnings } from '../utils/report'
import OverviewCard from './OverviewCard'
import PartError from './PartError'

const PLEDGE_TYPES = DONATION_TYPES.filter(({ id }) => id === 'pledges' || id === 'general_fund')

// Admin Overview: this month's confirmed pledges. Props: from useMonthlyReport(),
// so the numbers always match the Monthly report.
export default function OverviewPledges({ report, loading, error, reload }) {
  // Only what is missing from this total. Draft expenses have nothing to do with pledges.
  const warning = report && reportWarnings(report).find(({ id }) => id === 'receipts')

  return (
    <OverviewCard title="Confirmed pledges this month" to="/admin/reports" cy="overview-pledges">
      {loading && <p className="mt-3 text-muted">Loading…</p>}
      {error && <PartError message={error} onRetry={reload} cy="overview-pledges-error" />}
      {report && (
        <>
          <p
            className="mt-2 whitespace-nowrap font-display text-[28px] font-extrabold tracking-[-0.02em] text-brand"
            data-cy="overview-pledges-total"
          >
            {formatRM(confirmedPledges(report))}
          </p>
          <dl className="mt-2 space-y-1 text-[15px]">
            {PLEDGE_TYPES.map(({ id, label }) => (
              <div key={id} className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-muted">{label}</dt>
                <dd className="whitespace-nowrap font-semibold tabular-nums text-ink">{formatRM(report.donations[id])}</dd>
              </div>
            ))}
          </dl>
          {warning && (
            <p
              className="mt-3 rounded-xl bg-needed-bg px-3 py-2 text-sm text-needed-text"
              data-cy="overview-pledges-warning"
            >
              ! {warning.text}
            </p>
          )}
        </>
      )}
    </OverviewCard>
  )
}
