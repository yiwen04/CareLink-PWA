import { monthBars } from '../utils/heroMonthList'
import { monthName, monthStatusChip } from '../utils/heroMonths'

// The parts of a bar, in order. The words are the same as on the status chips.
const PARTS = [
  { id: 'paid', colours: 'bg-hero-paid text-white' },
  { id: 'pending', colours: 'bg-hero-pending text-ink' },
  { id: 'not_paid', colours: 'bg-hero-not-paid text-ink' },
  { id: 'missed', colours: 'bg-hero-missed text-white' },
].map((part) => ({ ...part, label: monthStatusChip(part.id).label }))

// "November 2026: 3 Paid, 1 Missed"
const describe = ({ period, counts }) =>
  `${monthName(period)}: ${PARTS.filter((p) => counts[p.id] > 0)
    .map((p) => `${counts[p.id]} ${p.label}`)
    .join(', ')}`

// Admin: how many heroes have paid, one bar per month. Props come from useHeroMonths().
// className: where it sits on the page. The layout follows the width of this card, not the screen.
// Screen readers hear one label with all the numbers instead of the drawing.
export default function HeroMonthBars({ months, loading, error, reload, className = 'mt-5 lg:max-w-3xl' }) {
  const { bars, most } = monthBars(months)
  const current = months[0]
  const title =
    current?.counts.all > 0
      ? `${current.counts.paid} of ${current.counts.all} heroes paid in ${monthName(current.period)}`
      : 'Monthly gifts'

  return (
    <section className={`glass @container rounded-[22px] p-5 md:p-6 ${className}`} data-cy="hero-month-bars">
      <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-brand">{title}</h2>

      {loading && <p className="mt-3 text-muted">Loading…</p>}

      {error && (
        <div className="mt-3 rounded-[14px] bg-urgent-bg p-4" role="alert" data-cy="hero-month-bars-error">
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

      {/* months is empty until the first answer */}
      {months.length > 0 && bars.length === 0 && <p className="mt-3 text-muted">No monthly gifts tracked yet.</p>}

      {bars.length > 0 && (
        <>
          <div role="img" aria-label={`Bar chart. ${bars.map(describe).join('. ')}.`} className="mt-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink">
              {PARTS.map((p) => (
                <li key={p.id} className="flex items-center gap-2">
                  <span className={`size-3.5 rounded-[4px] ${p.colours}`} />
                  {p.label}
                </li>
              ))}
            </ul>
            <ul className="mt-4 space-y-3">
              {bars.map(({ period, counts }) => (
                <li key={period} className="@xl:flex @xl:items-center @xl:gap-4">
                  <p className="mb-1 text-[15px] text-ink @xl:mb-0 @xl:w-36 @xl:shrink-0">{monthName(period)}</p>
                  <div className="min-w-0 @xl:flex-1">
                    {/* min-w-max: a short bar still fits the number in each of its parts */}
                    <div
                      className="flex min-w-max gap-0.5 overflow-hidden rounded-lg"
                      style={{ width: `${(counts.all / most) * 100}%` }}
                    >
                      {PARTS.filter((p) => counts[p.id] > 0).map((p) => (
                        <span
                          key={p.id}
                          className={`flex h-8 min-w-8 basis-0 items-center justify-center text-sm font-semibold tabular-nums ${p.colours}`}
                          style={{ flexGrow: counts[p.id] }}
                        >
                          {counts[p.id]}
                        </span>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-sm text-muted">Active heroes only.</p>
        </>
      )}
    </section>
  )
}
