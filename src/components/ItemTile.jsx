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
      className={`glass relative flex min-w-0 items-center gap-4 rounded-[22px] p-[18px] text-ink lg:min-h-[340px] lg:flex-col lg:items-stretch lg:gap-0 lg:rounded-[28px] lg:p-7 ${
        isClosed ? 'opacity-70' : 'transition hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transform-none'
      }`}
    >
      <ItemArt type={item.item_type} variant="small" className="h-12 w-12 shrink-0 lg:h-[72px] lg:w-[72px]" />

      <div className="min-w-0 flex-1 lg:flex lg:flex-col lg:justify-end lg:pt-9">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm text-muted lg:text-[15px]" data-cy="item-type-chip">{item.item_type}</p>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold lg:absolute lg:right-7 lg:top-7 lg:px-3 lg:py-1 ${badge.style}`}
          >
            {badge.label}
          </span>
        </div>
        <h3 className="mt-0.5 font-display text-[19px] font-bold leading-tight tracking-[-0.02em] break-words lg:mt-1 lg:text-2xl">
          {item.name}
        </h3>
        {item.description && <p className="mt-1 text-sm text-muted lg:mt-2 lg:text-[15px]">{item.description}</p>}
        <div className="mt-2.5 h-2 rounded-full bg-line lg:mt-5 lg:h-2.5">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 flex justify-between gap-3 text-sm text-muted lg:mt-3 lg:text-[15px]">
          <span>{pledgedText}</span>
          {leftText && <span className="font-semibold text-primary">{leftText}</span>}
        </p>
      </div>
    </Tile>
  )
}
