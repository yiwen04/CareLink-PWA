import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import PageTitle from '../components/PageTitle'
import DonationList from '../components/DonationList'
import DonationsNotice from '../components/DonationsNotice'
import { useMyDonations } from '../hooks/useMyDonations'
import { useSession } from '../hooks/useSession'
import { splitDonations } from '../utils/myDonations'

// /my-donations/history (US15): every donation of the logged-in donor, in two tabs.
// The tab lives in the address (?tab=pledges / ?tab=heroes), so Back and refresh keep it.
export default function DonationHistoryPage() {
  const session = useSession()
  const donations = useMyDonations(session?.user.id ?? null)
  const [searchParams, setSearchParams] = useSearchParams()

  // undefined = still checking: wait, so a refresh doesn't send a logged-in donor away
  if (session === undefined) {
    return (
      <p className="max-w-[640px] rounded-[22px] bg-white p-5 text-muted" data-cy="history-checking">
        Checking your login…
      </p>
    )
  }
  if (!session) return <Navigate to="/my-donations" replace />

  const { rows, loading, error, retry } = donations
  const { pledges, heroGifts } = splitDonations(rows) // newest first
  const tab = searchParams.get('tab') === 'heroes' ? 'heroes' : 'pledges'
  const ready = !loading && !error

  const tabs = [
    { id: 'pledges', label: 'Pledges', items: pledges, empty: 'No pledges yet', to: '/', link: 'See the Wishlist' },
    { id: 'heroes', label: 'Kids Heroes', items: heroGifts, empty: 'No Kids Heroes gifts yet', to: '/kids-heroes', link: 'See Kids Heroes' },
  ]
  const current = tabs.find((t) => t.id === tab)

  return (
    <div data-cy="donation-history">
      <Link
        to="/my-donations"
        className="mb-2 inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold text-primary hover:underline"
        data-cy="history-back"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Back to My donations
      </Link>
      <PageTitle title="Donation history" />

      <div role="tablist" aria-label="Type of donation" className="flex gap-5 lg:gap-7">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`history-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="history-panel"
            // replace: switching tabs doesn't fill up the Back history
            onClick={() => setSearchParams({ tab: t.id }, { replace: true })}
            className={`min-h-12 whitespace-nowrap border-b-[3px] ${
              tab === t.id ? 'border-primary font-semibold text-brand' : 'border-transparent text-muted hover:border-primary/30'
            }`}
            data-cy={`history-tab-${t.id}`}
          >
            {t.label}
            {ready && ` (${t.items.length})`}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="history-panel" aria-labelledby={`history-tab-${tab}`} className="mt-4 lg:mt-6">
        {!ready && <DonationsNotice error={error} onRetry={retry} />}
        {ready && current.items.length > 0 && (
          <DonationList rows={current.items} donations={donations} className="grid items-start gap-3 lg:grid-cols-2 lg:gap-5" />
        )}
        {ready && current.items.length === 0 && (
          <div className="max-w-[640px] rounded-[22px] bg-white p-5" data-cy="history-empty">
            <p className="font-semibold">{current.empty}</p>
            <Link to={current.to} className="mt-1 inline-flex min-h-11 items-center rounded-lg font-semibold text-primary underline underline-offset-4">
              {current.link}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
