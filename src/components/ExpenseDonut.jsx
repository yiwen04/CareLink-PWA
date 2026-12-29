import { donutArcs, percentText } from '../utils/expense'
import { formatRM } from '../utils/format'

// One fixed colour per category (index.css). Written in full, so Tailwind finds them.
const COLOURS = {
  'Rent & Salaries': { ring: 'stroke-cat-rent', square: 'bg-cat-rent' },
  Groceries: { ring: 'stroke-cat-groceries', square: 'bg-cat-groceries' },
  Utilities: { ring: 'stroke-cat-utilities', square: 'bg-cat-utilities' },
  'Therapy & Medical': { ring: 'stroke-cat-therapy', square: 'bg-cat-therapy' },
  Maintenance: { ring: 'stroke-cat-maintenance', square: 'bg-cat-maintenance' },
  Education: { ring: 'stroke-cat-education', square: 'bg-cat-education' },
  Others: { ring: 'stroke-cat-others', square: 'bg-cat-others' },
}
const colourOf = (category) => COLOURS[category] ?? COLOURS.Others

const GAP = 0.6 // space between two slices, in % of the ring

// Expenses by category as a ring, with every value written in the legend.
// slices: from categoryTotals(), at least one. total: their sum in RM.
// className: where it sits on the page. The layout follows the width of this card, not the screen.
// Screen readers hear one label with all the numbers instead of the drawing.
export default function ExpenseDonut({ title, slices, total, className = 'mt-5 lg:max-w-3xl' }) {
  const totalText = formatRM(total)
  const arcs = donutArcs(slices)
  const label = `Donut chart. Total ${totalText}. ${slices
    .map((s) => `${s.category}: ${formatRM(s.total)}, ${percentText(s.percent)}`)
    .join('. ')}.`

  return (
    <section className={`glass @container rounded-[22px] p-5 md:p-6 ${className}`} data-cy="expense-donut">
      <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-brand">{title}</h2>
      <div role="img" aria-label={label} className="mt-4 flex flex-col items-center gap-5 @xl:flex-row @xl:gap-8">
        <svg viewBox="0 0 200 200" className="w-52 shrink-0 @xl:w-56">
          {/* Start at 12 o'clock */}
          <g transform="rotate(-90 100 100)">
            {arcs.map(({ category, start, size }) => (
              <circle
                key={category}
                cx="100"
                cy="100"
                r="86"
                pathLength="100"
                fill="none"
                strokeWidth="24"
                strokeDasharray={arcs.length === 1 ? undefined : `${size - GAP} 100`}
                strokeDashoffset={-start}
                className={colourOf(category).ring}
              />
            ))}
          </g>
          <text x="100" y="88" textAnchor="middle" fontSize="13" className="fill-muted">
            Total
          </text>
          {/* Longer amounts get smaller letters, so they stay inside the ring */}
          <text
            x="100"
            y="110"
            textAnchor="middle"
            fontSize={Math.min(20, 220 / totalText.length)}
            className="fill-brand font-display font-extrabold"
          >
            {totalText}
          </text>
        </svg>

        <ul className="w-full min-w-0 space-y-2.5 text-[15px] @xl:flex-1">
          {slices.map((s) => (
            <li key={s.category} className="flex items-center gap-2.5">
              <span className={`size-3.5 shrink-0 rounded-[4px] ${colourOf(s.category).square}`} />
              <span className="min-w-0 flex-1 text-ink">{s.category}</span>
              <span className="whitespace-nowrap font-semibold tabular-nums text-ink">{formatRM(s.total)}</span>
              <span className="w-11 shrink-0 text-right tabular-nums text-muted">{percentText(s.percent)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
