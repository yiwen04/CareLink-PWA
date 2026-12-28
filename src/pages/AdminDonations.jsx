import { useSearchParams } from 'react-router-dom'
import { usePendingPledges } from '../hooks/usePendingPledges'
import { usePendingHeroes } from '../hooks/usePendingHeroes'
import { useFlashMessage } from '../hooks/useFlashMessage'
import PendingList from '../components/PendingList'
import PledgeRow from '../components/PledgeRow'
import PledgeTable from '../components/PledgeTable'
import HeroRow from '../components/HeroRow'
import HeroTable from '../components/HeroTable'
import GeneralFundCard from '../components/GeneralFundCard'
import RecentDonations from '../components/RecentDonations'

// Admin: everything waiting to be checked against the bank statement.
// Tabs: wish list pledges and Kids Hero subscriptions (oldest first), plus
// Recent: already approved ones, to view or resend their e-receipts.
// The tab lives in the address (?tab=heroes / ?tab=recent), so Back and refresh keep it.
export default function AdminDonations() {
  const [searchParams, setSearchParams] = useSearchParams()
  const asked = searchParams.get('tab')
  const tab = asked === 'heroes' || asked === 'recent' ? asked : 'pledges'

  const pledges = usePendingPledges()
  const heroes = usePendingHeroes()
  const [flash, setFlash] = useFlashMessage() // e.g. "Confirmed Aisha's donation."

  function showTab(name) {
    setFlash(null)
    // replace: switching tabs doesn't fill up the Back history
    setSearchParams(name === 'pledges' ? {} : { tab: name }, { replace: true })
  }

  const tabs = [
    { id: 'pledges', label: 'Pledges', count: pledges.loading ? null : pledges.pledges.length },
    { id: 'heroes', label: 'Kids Heroes', count: heroes.loading ? null : heroes.heroes.length },
    { id: 'recent', label: 'Recent', count: null }, // no badge: nothing is waiting there
  ]

  return (
    <div>
      <h1 className="font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">
        Donations waiting
      </h1>
      <p className="mt-2 text-muted lg:text-[17px]">Match each donation against your bank statement, then confirm it.</p>

      <div className="mt-3 lg:mt-6 lg:flex lg:items-center lg:justify-between lg:gap-6">
        {/* Tabs: an underline marks the open one */}
        <div role="tablist" aria-label="Type of donation" className="flex shrink-0 gap-5 lg:gap-7">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => showTab(t.id)}
              className={`min-h-12 whitespace-nowrap border-b-[3px] ${
                tab === t.id ? 'border-primary font-semibold text-brand' : 'border-transparent text-muted hover:border-primary/30'
              }`}
              data-cy={`donations-tab-${t.id}`}
            >
              {t.label}
              {t.count > 0 && ` (${t.count})`}
            </button>
          ))}
        </div>
        {tab === 'pledges' && (
          <div className="mt-3 lg:mt-0">
            <GeneralFundCard />
          </div>
        )}
      </div>

      {flash && (
        <p role="status" className="mt-4 rounded-xl bg-green-100 px-4 py-3 text-sm text-green-800" data-cy="donations-flash">
          {flash}
        </p>
      )}

      <div role="tabpanel">
        {tab === 'recent' && <RecentDonations />}
        {tab === 'pledges' && (
          <PendingList
            items={pledges.pledges}
            loading={pledges.loading}
            error={pledges.error}
            reload={pledges.reload}
            emptyTitle="No donations waiting"
            emptyText="New pledges will appear here."
            renderItem={(pledge) => (
              <PledgeRow pledge={pledge} availability={pledges.availability.get(pledge.wishlist_item_id)} />
            )}
            table={<PledgeTable pledges={pledges.pledges} availability={pledges.availability} />}
            cy="donations"
          />
        )}
        {tab === 'heroes' && (
          <PendingList
            items={heroes.heroes}
            loading={heroes.loading}
            error={heroes.error}
            reload={heroes.reload}
            emptyTitle="No Kids Heroes waiting"
            emptyText="New Kids Hero sign-ups will appear here."
            renderItem={(hero) => <HeroRow hero={hero} />}
            table={<HeroTable heroes={heroes.heroes} />}
            cy="heroes"
          />
        )}
      </div>
    </div>
  )
}
