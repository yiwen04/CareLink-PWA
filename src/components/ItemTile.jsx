import { Link } from 'react-router-dom'
import ItemArt from './ItemArt'
import { describeItem } from '../utils/wishlist'

// One item in "All items". Phone and tablet: a row with the drawing on the left.
// Computer: a tall tile. An item that can't be pledged any more is not a link.
export default function ItemTile({ item }) {
  const { isClosed, isFullyPledged, badge, percent, pledgedText, leftText } = describeItem(item)
  const Tile = isClosed ? 'div' : Link

  return (
    <Tile
      to={isClosed ? undefined : `/pledge/${item.id}`}
      data-cy={isFullyPledged ? 'wishlist-card-full' : 'wishlist-card'}
      aria-disabled={isClosed || undefined}
      className={`glass relative flex min-w-0 items-center gap-3 rounded-2xl px-3.5 py-3 md:gap-4 md:rounded-[22px] md:p-[18px] text-ink lg:min-h-[340px] lg:flex-col lg:items-stretch lg:gap-0 lg:rounded-[28px] lg:p-7 ${
        isClosed ? '' : 'transition hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transform-none'
      }`}
    >
      <ItemArt type={item.item_type} variant="small" className={`h-9 w-9 shrink-0 md:h-12 md:w-12 lg:h-[72px] lg:w-[72px] ${isClosed ? 'opacity-50' : ''}`} />

      <div className="min-w-0 flex-1 lg:flex lg:flex-col lg:justify-end lg:pt-9">
        <p className="sr-only text-sm text-muted md:not-sr-only lg:text-[15px]" data-cy="item-type-chip">{item.item_type}</p>
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 font-display text-[17px] font-bold leading-tight tracking-[-0.02em] break-words md:mt-0.5 md:text-[19px] lg:mt-1 lg:text-2xl">
            {item.name}
          </h3>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold leading-tight lg:absolute lg:right-7 lg:top-7 lg:px-3 lg:py-1 ${badge.style}`}
          >
            {badge.label}
          </span>
        </div>
        {item.description && <p className="mt-0.5 truncate text-sm text-muted md:mt-1 md:whitespace-normal lg:mt-2 lg:text-[15px]">{item.description}</p>}
        {item.accepts_physical && !isClosed && (
          <p className="mt-1.5 lg:mt-2.5">
            <span className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-sm font-semibold text-brand" data-cy="item-can-be-sent">
              Can be sent
            </span>
          </p>
        )}
        <div className="mt-2 h-1.5 rounded-full bg-line md:mt-2.5 md:h-2 lg:mt-5 lg:h-2.5">
          <div
            className={`h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none ${isClosed ? 'opacity-50' : ''}`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-1 flex justify-between gap-3 text-sm md:mt-2 text-muted lg:mt-3 lg:text-[15px]">
          <span>{pledgedText}</span>
          {leftText && <span className="font-semibold text-primary">{leftText}</span>}
        </p>
      </div>
    </Tile>
  )
}
