import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import BadgeRow from './BadgeRow'
import DonationList from './DonationList'
import DonationsNotice from './DonationsNotice'
import HeroBadge from './HeroBadge'
import HeroSummary from './HeroSummary'
import { useMyDonations } from '../hooks/useMyDonations'
import { heroState } from '../utils/heroState'
import { bestHeroBadges, splitDonations } from '../utils/myDonations'

const SECTION_TITLE = 'font-display text-xl font-bold tracking-[-0.02em] text-brand lg:text-[26px]'
const SECONDARY =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors border-2 border-primary text-primary hover:bg-accent'

// How many donations each computer column shows before "See all"
const COLUMN_MAX = 3

// The logged-in donor's donations on "My donations".
// Phone and tablet: a profile (Kids Hero box, latest pledge, link to the history page).
// Computer: badge box, then the latest pledges and Kids Heroes side by side.
// userId: the logged-in user's id (a new id loads again).
export default function DonationHistory({ userId }) {
  const donations = useMyDonations(userId)
  const { rows, loading, error, retry } = donations

  if (loading || error) return <DonationsNotice error={error} onRetry={retry} />

  if (rows.length === 0) {
    return (
      <div className="max-w-[640px] rounded-[28px] bg-white p-5 md:p-8" data-cy="my-donations-empty">
        <p className="font-semibold text-ink">No donations found for this email</p>
        <p className="mt-1 text-sm text-muted">
          Donations show here when you pledge or sign up with the same email you logged in with.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Link to="/" className={SECONDARY} data-cy="my-donations-empty-wishlist">
            Wish List
          </Link>
          <Link to="/kids-heroes" className={SECONDARY} data-cy="my-donations-empty-heroes">
            Kids Heroes
          </Link>
        </div>
      </div>
    )
  }

  const { pledges, heroes, heroGifts } = splitDonations(rows) // newest first
  const both = pledges.length > 0 && heroGifts.length > 0
  const badges = bestHeroBadges(rows)
  const { state, hero } = heroState(heroes)
  const isEx = state === 'inactive' // the badge box stays, with grey badges and "Give again"

  // One computer column: the latest few, and "See all" if there are more
  const column = (title, items, tab, cy) => (
    <section className="min-w-0" data-cy={cy}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={SECTION_TITLE}>{title}</h2>
        {items.length > COLUMN_MAX && (
          <Link
            to={`/my-donations/history?tab=${tab}`}
            aria-label={`See all ${title}`}
            className="-my-2 rounded-lg py-2 font-semibold text-primary hover:underline"
            data-cy={`${cy}-all`}
          >
            See all ({items.length})
          </Link>
        )}
      </div>
      <DonationList rows={items.slice(0, COLUMN_MAX)} donations={donations} className="mt-3 space-y-3" />
    </section>
  )

  return (
    <>
      {/* Phone and tablet */}
      <div className="space-y-6 lg:hidden" data-cy="my-donations-profile">
        <HeroSummary heroes={heroes} />

        <section data-cy="my-donations-latest">
          <h2 className={SECTION_TITLE}>Latest pledge</h2>
          {pledges.length > 0 ? (
            <DonationList rows={pledges.slice(0, 1)} donations={donations} className="mt-3" />
          ) : (
            <div className="mt-3 rounded-[22px] bg-white p-4 md:p-5">
              <p className="text-muted">No pledges yet</p>
              <Link to="/" className="mt-1 inline-flex min-h-11 items-center rounded-lg font-semibold text-primary underline underline-offset-4">
                See the Wishlist
              </Link>
            </div>
          )}
        </section>

        <Link
          to="/my-donations/history"
          className="flex min-h-14 items-center justify-between gap-3 rounded-[22px] bg-white px-4 py-3 shadow-[0_8px_24px_rgba(27,35,80,0.1)] transition-colors hover:bg-accent md:px-5"
          data-cy="my-donations-history-link"
        >
          <span className="font-display font-semibold text-brand">Donation history</span>
          <span className="flex shrink-0 items-center gap-1 text-muted">
            {rows.length} {rows.length === 1 ? 'donation' : 'donations'}
            <ChevronRight size={20} aria-hidden="true" />
          </span>
        </Link>
      </div>

      {/* Computer */}
      <div className="hidden space-y-10 lg:block">
        {(badges.length > 0 || isEx) && (
          <section
            className="flex items-center justify-between gap-8 rounded-[32px] bg-brand p-8 text-white"
            data-cy="my-donations-badges"
            data-state={state}
          >
            <div>
              <h2 className="font-display text-4xl font-bold tracking-[-0.02em]">
                {isEx ? 'Your badges are waiting' : 'Your Kids Hero badge'}
              </h2>
              {isEx && <p className="mt-2 text-[17px] text-line">They come back once your next gift is confirmed.</p>}
              <Link
                to={`/hero/${hero.id}`}
                className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-highlight px-6 text-center font-display font-semibold text-ink transition-opacity hover:opacity-90 focus-visible:outline-white"
                data-cy="my-donations-hero-link"
              >
                {isEx ? 'Give again' : 'Open my Kids Hero page'}
              </Link>
            </div>
            {isEx ? (
              <BadgeRow earned={[]} />
            ) : (
              <div className="flex flex-wrap items-start justify-center gap-8">
                {badges.map((slug) => (
                  <HeroBadge key={slug} slug={slug} onDark />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Side by side when there are both kinds, otherwise one normal-width column */}
        <div className={both ? 'grid grid-cols-2 items-start gap-8' : 'max-w-[640px]'}>
          {pledges.length > 0 && column('Wish list pledges', pledges, 'pledges', 'my-donations-pledges')}
          {heroGifts.length > 0 && column('Kids Heroes', heroGifts, 'heroes', 'my-donations-heroes')}
        </div>
      </div>
    </>
  )
}
