import { Link } from 'react-router-dom'
import BadgeRow from './BadgeRow'
import HeroBadge from './HeroBadge'
import { formatDate } from '../utils/format'
import { formatHeroAmount } from '../utils/heroAmount'
import { heroState } from '../utils/heroState'

const BUTTON =
  'mt-4 flex min-h-12 w-full items-center justify-center rounded-full bg-highlight px-4 text-center font-display font-semibold text-ink transition-opacity hover:opacity-90 focus-visible:outline-white md:w-auto md:max-w-[320px]'
const TITLE = 'font-display text-xl font-bold tracking-[-0.02em]'

// The navy Kids Hero box on My donations (phone and tablet).
// heroes: the donor's subscriptions, newest first.
export default function HeroSummary({ heroes }) {
  const { state, hero, monthlyAmount, earned } = heroState(heroes)

  const pageLink = hero && (
    <Link
      to={`/hero/${hero.id}`}
      className="mt-3 inline-flex min-h-11 items-center rounded-lg font-semibold text-highlight underline underline-offset-4 focus-visible:outline-white"
      data-cy="hero-summary-link"
    >
      Open my Kids Hero page
    </Link>
  )

  return (
    <section className="rounded-[22px] bg-brand p-5 text-white md:p-8" data-cy="hero-summary" data-state={state}>
      {state === 'active' && (
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className={TITLE}>Kids Hero</h2>
            <span className="shrink-0 rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">Active</span>
          </div>
          <p className="mt-1 text-line">
            {formatHeroAmount(monthlyAmount)} a month
            {hero.started_at && `, since ${formatDate(hero.started_at)}`}
          </p>
          <div className="mt-4">
            <BadgeRow earned={earned} />
          </div>
          {pageLink}
        </>
      )}

      {state === 'pending' && (
        <div className="flex items-center gap-4">
          <div className="w-20 shrink-0 md:w-24">
            <HeroBadge slug="pending" showLabel={false} />
          </div>
          <div className="min-w-0">
            <h2 className={TITLE}>We're checking your transfer</h2>
            {pageLink}
          </div>
        </div>
      )}

      {state === 'inactive' && (
        <>
          <h2 className={TITLE}>Your badges are waiting</h2>
          <p className="mt-1 text-line">They come back once your next gift is confirmed.</p>
          <div className="mt-4">
            <BadgeRow earned={earned} />
          </div>
          <Link to={`/hero/${hero.id}`} className={BUTTON} data-cy="hero-summary-give-again">
            Give again
          </Link>
        </>
      )}

      {state === 'none' && (
        <>
          <p>Give monthly and earn Kids Hero badges.</p>
          <Link
            to="/kids-heroes"
            className={BUTTON}
            data-cy="hero-summary-join"
          >
            Become a Kids Hero
          </Link>
        </>
      )}
    </section>
  )
}
