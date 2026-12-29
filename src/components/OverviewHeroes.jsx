import { HERO_TARGET } from '../config/targets'
import { progressTo } from '../utils/progress'
import OverviewCard from './OverviewCard'
import PartError from './PartError'
import ProgressBar from './ProgressBar'

// Admin Overview: active Kids Heroes against the target. Props: from useAdminOverview().
export default function OverviewHeroes({ overview, loading, error, reload }) {
  const progress = overview && progressTo(overview.active_heroes, HERO_TARGET)

  return (
    <OverviewCard title="Active Kids Heroes" to="/admin/heroes" cy="overview-heroes">
      {loading && <p className="mt-3 text-muted">Loading…</p>}
      {error && <PartError message={error} onRetry={reload} cy="overview-heroes-error" />}
      {progress && (
        <>
          <div className="mt-2 flex items-baseline justify-between gap-3">
            <p className="text-muted">
              <strong className="font-display text-[28px] font-extrabold tracking-[-0.02em] text-brand">
                {overview.active_heroes}
              </strong>{' '}
              of {HERO_TARGET}
            </p>
            <p className="font-semibold tabular-nums text-ink">{progress.text}</p>
          </div>
          <div className="mt-2">
            <ProgressBar
              progress={progress}
              label="Active Kids Heroes"
              valueText={`${overview.active_heroes} of ${HERO_TARGET}, ${progress.text}`}
            />
          </div>
        </>
      )}
    </OverviewCard>
  )
}
