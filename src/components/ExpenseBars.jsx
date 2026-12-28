import { formatRM } from '../utils/format'
import { barWidth } from '../utils/report'

// Expenses by category as simple bars. The amount is always written next to the
// bar, so the bar itself is only decoration for screen readers.
export default function ExpenseBars({ expenses }) {
  return (
    <ul className="space-y-4" data-cy="report-categories">
      {expenses.map(({ category, total }) => (
        <li key={category}>
          <div className="flex justify-between gap-3">
            <span className="text-ink">{category}</span>
            <span className="whitespace-nowrap font-semibold tabular-nums text-ink">{formatRM(total)}</span>
          </div>
          <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-primary" style={{ width: `${barWidth(total, expenses)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
