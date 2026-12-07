import { Link } from 'react-router-dom'
import DonationCard from './DonationCard'
import HeroBadge from './HeroBadge'
import { useMyDonations } from '../hooks/useMyDonations'
import { bestHeroBadges, splitDonations } from '../utils/myDonations'

const SECTION_TITLE = 'font-display text-sm font-semibold uppercase tracking-widest text-brand'
const SECONDARY =
  'block w-full rounded-full border-2 border-primary py-3 text-center font-display text-sm font-semibold uppercase tracking-widest text-primary'

// The logged-in donor's donations: badge, then pledges, then Kids Heroes.
// userId: the logged-in user's id (a new id loads again).
export default function DonationHistory({ userId }) {
  const { rows, loading, error, retry, downloading, downloadError, downloadReceipt } = useMyDonations(userId)

  if (loading) {
    return (
      <p className="text-center text-muted" data-cy="my-donations-loading">
        Loading your donations…
      </p>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-urgent-bg p-4" role="alert" data-cy="my-donations-error">
        <p className="text-sm text-urgent-text">{error}</p>
        <button
          type="button"
          onClick={retry}
          className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold uppercase tracking-widest text-urgent-text"
          data-cy="my-donations-retry"
        >
          Try again
        </button>
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="glass rounded-[22px] p-6 text-center" data-cy="my-donations-empty">
        <p className="font-semibold text-ink">No donations found for this email</p>
        <p className="mt-1 text-sm text-muted">
          Donations show here when you pledge or sign up with the same email you logged in with.
        </p>
        <div className="mt-4 space-y-3">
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
    <div className="space-y-6">
      {badges.length > 0 && (
        <section
          className="glass rounded-[22px] p-6 outline-2 -outline-offset-1 outline-highlight"
          data-cy="my-donations-badges"
        >
          <h2 className={`${SECTION_TITLE} text-center`}>Your Kids Hero badge</h2>
          <div className="mt-4 flex flex-wrap items-start justify-center gap-4">
            {badges.map((slug) => (
              <HeroBadge key={slug} slug={slug} />
            ))}
          </div>
        </section>
      )}

      {pledges.length > 0 && (
        <section data-cy="my-donations-pledges">
          <h2 className={SECTION_TITLE}>Wish list pledges</h2>
          {list(pledges)}
        </section>
      )}

      {heroes.length > 0 && (
        <section data-cy="my-donations-heroes">
          <h2 className={SECTION_TITLE}>Kids Heroes</h2>
          {list(heroes)}
        </section>
      )}
    </div>
  )
}
