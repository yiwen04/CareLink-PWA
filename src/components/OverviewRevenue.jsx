import { MONTHLY_TARGET_RM } from '../config/targets'
import { formatRM } from '../utils/format'
import { progressTo } from '../utils/progress'
import PartError from './PartError'
import ProgressBar from './ProgressBar'

// Admin Overview, main card: received from Kids Heroes this month, against the target.
// The promised amount is only written under it, never added. Props: from useAdminOverview().
export default function OverviewRevenue({ overview, loading, error, reload }) {
  const progress = overview && progressTo(overview.hero_received, MONTHLY_TARGET_RM)
  const target = formatRM(MONTHLY_TARGET_RM)

  return (
    <section className="rounded-[28px] bg-brand p-5 text-white md:p-8" data-cy="overview-revenue">
      <h2 className="font-display text-xl font-bold tracking-[-0.02em]">Monthly support from Kids Heroes</h2>

      {loading && <p className="mt-3 text-accent">Loading…</p>}
      {error && <PartError message={error} onRetry={reload} cy="overview-revenue-error" />}

      {progress && (
        <>
          <div className="mt-3 flex items-end justify-between gap-3">
            <p className="min-w-0 text-accent">
              <strong className="whitespace-nowrap font-display text-[32px] font-extrabold leading-tight tracking-[-0.03em] text-highlight md:text-[40px]">
                {formatRM(overview.hero_received)}
              </strong>{' '}
              <span className="whitespace-nowrap">of {target}</span>
            </p>
            <p className="shrink-0 font-display text-xl font-bold tabular-nums">{progress.text}</p>
          </div>
          <div className="mt-3">
            <ProgressBar
              progress={progress}
              label="Monthly support from Kids Heroes"
              valueText={`${formatRM(overview.hero_received)} of ${target}, ${progress.text}`}
              onNavy
            />
          </div>
          <p className="mt-4 text-accent">
            If every active hero gives this month:{' '}
            <span className="whitespace-nowrap font-semibold text-white" data-cy="overview-promised">
              {formatRM(overview.hero_promised)}
            </span>
          </p>
        </>
      )}
    </section>
  )
}
