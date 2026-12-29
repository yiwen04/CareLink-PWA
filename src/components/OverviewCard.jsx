import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

// A small white card on the admin Overview page. to: the page it opens. The link is the
// title, stretched over the whole card, so screen readers hear a short name.
// Without "to" the card is not a link itself.
export default function OverviewCard({ title, to, className = '', cy, children }) {
  return (
    <section
      className={`relative rounded-[22px] bg-white p-5 shadow-[0_8px_24px_rgba(27,35,80,0.07)] ${className}`}
      data-cy={cy}
    >
      <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-brand">
        {to ? (
          <Link
            to={to}
            className="flex items-center justify-between gap-2 after:absolute after:inset-0 after:rounded-[22px] hover:underline"
          >
            {title}
            <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
          </Link>
        ) : (
          title
        )}
      </h2>
      {children}
    </section>
  )
}
