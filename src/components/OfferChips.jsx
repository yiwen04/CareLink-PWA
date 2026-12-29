import { isPastExpected } from '../utils/delivery'

const CHIP = 'whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold'

// "Item", plus "! Past expected date" when the item is late. For item offers only (US13).
export default function OfferChips({ pledge }) {
  return (
    <>
      <span className={`${CHIP} bg-accent text-brand`} data-cy="offer-chip">
        Item
      </span>
      {isPastExpected(pledge) && (
        <span className={`${CHIP} bg-needed-bg text-needed-text`} data-cy="offer-late">
          ! Past expected date
        </span>
      )}
    </>
  )
}
