import { Link } from 'react-router-dom'
import { formatDate, formatRM } from '../utils/format'
import SlipChip from './SlipChip'

// One pending Kids Hero on "Donations waiting" (phone and tablet; a computer shows HeroTable).
// Same card style as PledgeRow. Tapping opens the detail page.
export default function HeroRow({ hero }) {
  return (
    <Link
      to={`/admin/heroes/${hero.id}`}
      className="block rounded-[22px] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(27,35,80,0.07)] transition active:scale-[0.98]"
      data-cy="hero-row"
    >
      <div className="flex justify-between gap-3 text-[17px] font-semibold">
        <h2 className="min-w-0 truncate">{hero.donor_name}</h2>
        <p className="shrink-0">{formatRM(hero.amount)} / month</p>
      </div>
      <p className="mt-0.5 text-[15px] text-muted">
        Kids Hero{hero.subscription_tiers?.is_custom ? ' · custom amount' : ''}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <SlipChip row={hero} expected={hero.amount} />
        <p className="text-[15px] text-muted">{formatDate(hero.created_at)}</p>
      </div>
    </Link>
  )
}
