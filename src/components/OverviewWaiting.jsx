import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import OverviewCard from './OverviewCard'

const LISTS = [
  { id: 'pledges', label: 'Pledges', to: '/admin/donations' },
  { id: 'heroes', label: 'Kids Heroes sign-ups', to: '/admin/donations?tab=heroes' },
  { id: 'monthly', label: 'Monthly receipts', to: '/admin/heroes?show=pending' },
]

// Admin Overview: what still has to be checked. counts: from usePendingCount(), where
// null means loading or failed. That shows as "–", never as 0.
export default function OverviewWaiting({ counts, className }) {
  const nothing = LISTS.every(({ id }) => counts[id] === 0)

  return (
    <OverviewCard title="Waiting for you" className={className} cy="overview-waiting">
      {nothing ? (
        <p className="mt-3 text-muted">Nothing waiting</p>
      ) : (
        <ul className="mt-1 divide-y divide-line">
          {LISTS.map(({ id, label, to }) => (
            <li key={id}>
              <Link
                to={to}
                className="flex min-h-11 items-center gap-2 text-ink hover:underline"
                data-cy={`overview-waiting-${id}`}
              >
                <span className="min-w-0 flex-1">{label}</span>
                {counts[id] === null ? (
                  <span className="font-semibold text-muted">
                    <span aria-hidden="true">–</span>
                    <span className="sr-only">number not available</span>
                  </span>
                ) : (
                  <span
                    className={`font-semibold tabular-nums ${
                      counts[id] > 0 ? 'rounded-full bg-needed-bg px-2.5 text-needed-text' : 'text-muted'
                    }`}
                  >
                    {counts[id]}
                  </span>
                )}
                <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </OverviewCard>
  )
}
