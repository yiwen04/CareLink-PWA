import HeroBadge from './HeroBadge'
import { BADGES } from '../utils/heroBadges'

const EARNABLE = ['kids-hero', 'bronze', 'silver', 'gold']

// The four badges a Kids Hero can earn, in one row, for the navy box on My donations.
// earned: slugs to show in colour. The rest are grey.
export default function BadgeRow({ earned }) {
  return (
    <div className="grid grid-cols-4 gap-2 md:gap-6">
      {EARNABLE.map((slug) => (
        <div key={slug} className="flex flex-col items-center text-center">
          <HeroBadge slug={slug} locked={!earned.includes(slug)} showLabel={false} />
          <p className="mt-1 text-sm leading-tight text-line">{BADGES[slug].caption}</p>
        </div>
      ))}
    </div>
  )
}
