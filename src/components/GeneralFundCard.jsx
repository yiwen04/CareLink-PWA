import { useGeneralFund } from '../hooks/useGeneralFund'
import { formatRM } from '../utils/format'

// Admin: running total of donations redirected to the General Fund,
// so the money trail stays transparent. One or two lines of text, no box.
export default function GeneralFundCard() {
  const { fund, error } = useGeneralFund()

  if (error) {
    return (
      <p className="rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="general-fund-error">
        Couldn't load the General Fund total.
      </p>
    )
  }
  if (!fund) return <p className="text-muted">Loading General Fund…</p>

  return (
    <section aria-label="General Fund" className="text-muted lg:text-right" data-cy="general-fund">
      <p>
        General Fund (daily needs){' '}
        <strong className="whitespace-nowrap text-brand" data-cy="general-fund-total">{formatRM(fund.total)}</strong>
      </p>
      <p className="text-sm">
        {fund.count === 0
          ? 'Nothing redirected yet.'
          : `From ${fund.count} redirected ${fund.count === 1 ? 'pledge' : 'pledges'}.`}
        {fund.unpriced > 0 &&
          ` ${fund.unpriced} ${fund.unpriced === 1 ? 'is' : 'are'} for an item with no price, so the total may be higher.`}
      </p>
    </section>
  )
}
