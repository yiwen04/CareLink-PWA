import { Link } from 'react-router-dom'
import DonationCard from './DonationCard'
import HeroBadge from './HeroBadge'
import { useMyDonations } from '../hooks/useMyDonations'
import { bestHeroBadges, splitDonations } from '../utils/myDonations'

const SECTION_TITLE = 'font-display text-xl font-bold tracking-[-0.02em] text-brand lg:text-[26px]'
const SECONDARY =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors border-2 border-primary text-primary hover:bg-accent'

// The logged-in donor's donations: badge, then pledges, then Kids Heroes.
// userId: the logged-in user's id (a new id loads again).
export default function DonationHistory({ userId }) {
  const { rows, loading, error, retry, downloading, downloadError, downloadReceipt } = useMyDonations(userId)

  if (loading) {
    return (
      <p className="max-w-[640px] rounded-[22px] bg-white p-5 text-muted" data-cy="my-donations-loading">
        Loading your donations…
      </p>
    )
  }

  if (error) {
    return (
      <div className="max-w-[640px] rounded-[22px] bg-urgent-bg p-5" role="alert" data-cy="my-donations-error">
        <p className="text-urgent-text">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text"
          data-cy="my-donations-retry"
        >
          Try again
        </button>
      </div>
    )
  }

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

  const { pledges, heroes } = splitDonations(rows)
  const both = pledges.length > 0 && heroes.length > 0
  const badges = bestHeroBadges(rows)

  const list = (items) => (
    <ul className="mt-3 space-y-3">
      {items.map((row) => (
        <DonationCard
          key={`${row.kind}-${row.id}`}
          row={row}
          downloading={downloading === row.id}
          downloadError={downloadError?.id === row.id ? downloadError.message : null}
          onDownload={downloadReceipt}
        />
      ))}
    </ul>
  )

  return (
    <div className="space-y-6 lg:space-y-10">
      {badges.length > 0 && (
        <section
          className="rounded-[22px] bg-brand p-5 text-white md:flex md:items-center md:justify-between md:gap-8 md:p-8 lg:rounded-[32px]"
          data-cy="my-donations-badges"
        >
          <h2 className="font-display text-xl font-bold tracking-[-0.02em] lg:text-4xl">Your Kids Hero badge</h2>
          <div className="mt-4 flex flex-wrap items-start justify-center gap-4 md:mt-0 md:gap-8">
            {badges.map((slug) => (
              <HeroBadge key={slug} slug={slug} onDark />
            ))}
          </div>
        </section>
      )}

      {/* Computer: side by side when there are both kinds, otherwise one normal-width column */}
      <div className={both ? 'grid items-start gap-6 lg:grid-cols-2 lg:gap-8' : 'max-w-[640px]'}>
        {pledges.length > 0 && (
          <section className="min-w-0" data-cy="my-donations-pledges">
            <h2 className={SECTION_TITLE}>Wish list pledges</h2>
            {list(pledges)}
          </section>
        )}

        {heroes.length > 0 && (
          <section className="min-w-0" data-cy="my-donations-heroes">
            <h2 className={SECTION_TITLE}>Kids Heroes</h2>
            {list(heroes)}
          </section>
        )}
      </div>
    </div>
  )
}
