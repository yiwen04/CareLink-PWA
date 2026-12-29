import { Link, useLocation } from 'react-router-dom'
import OfferNextSteps from '../components/OfferNextSteps'
import PageTitle from '../components/PageTitle'
import { deliveryLabel } from '../utils/delivery'
import { formatDate } from '../utils/format'
import { thankYouSteps } from '../utils/thankYouSteps'

const CARD = 'rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8'
const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors bg-primary text-white hover:bg-brand disabled:opacity-60 disabled:hover:bg-primary'
const SECONDARY =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors border-2 border-primary text-primary hover:bg-accent disabled:opacity-60'

// Last step of the donor pledge flow.
// PledgeForm sends the pledge summary here as router "state" (kept in the browser
// history, never in the URL). Visitors cannot read pledges back from the database
// (RLS), so if the page is opened directly or refreshed we show a general thank-you.
export default function PledgeThankYou() {
  const { state: pledge } = useLocation()

  const backButton = (
    <div className="mt-5 grid gap-3 md:grid-cols-2">
      <Link to="/" data-cy="thanks-back" className={PRIMARY}>
        Back to wishlist
      </Link>
      {/* "My donations" login, prefilled with the email from the form when we have it.
          Passed as router state, never in the URL (PDPA). */}
      <Link
        to="/my-donations"
        state={pledge?.email ? { email: pledge.email } : undefined}
        data-cy="thanks-track-donations"
        className={SECONDARY}
      >
        Track your donations
      </Link>
    </div>
  )

  if (!pledge) {
    return (
      <div className="mx-auto max-w-[640px]" data-cy="pledge-thanks">
        <PageTitle sentence title="Thank you for your support!" />
        <div className={CARD}>
          <p>If you made a pledge, we will confirm it by email once we receive your transfer.</p>
          {backButton}
        </div>
      </div>
    )
  }

  // The donor sends the item itself: contact, address and next steps instead of money (US13)
  if (pledge.type === 'item') {
    return (
      <div className="mx-auto max-w-[640px]" data-cy="offer-thanks">
        <PageTitle sentence title={`Thank you, ${pledge.name}!`} description="Your offer is saved. We keep this quantity for you." />
        <div className={CARD}>
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 font-semibold break-words">{pledge.qty} × {pledge.itemName}</p>
            <span className="shrink-0 rounded-full bg-needed-bg px-3 py-1 text-sm font-semibold text-needed-text">Pending</span>
          </div>
          <p className="mt-1 text-sm text-muted">
            {deliveryLabel(pledge.delivery.method)}, expected {formatDate(pledge.delivery.date)}
          </p>
          <p className="mt-1 text-sm text-muted">
            Reference: <span data-cy="pledge-reference" className="font-semibold text-ink">{pledge.reference}</span>
          </p>
          <OfferNextSteps offer={pledge} />
          {backButton}
        </div>
      </div>
    )
  }

  const { name, itemName, qty, amount, reference, hasReceipt } = pledge

  // The transfer already happened in the checkout sheet, so no bank details here
  const steps = thankYouSteps(hasReceipt)

  return (
    <div className="mx-auto max-w-[640px]" data-cy="pledge-thanks">
      <PageTitle sentence title={`Thank you, ${name}!`} description="Your pledge is saved. Here is your summary." />

      <div className={CARD}>
        {/* Pledge summary */}
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 font-semibold break-words">{qty} × {itemName}</p>
          <span className="shrink-0 rounded-full bg-needed-bg px-3 py-1 text-sm font-semibold text-needed-text">
            Pending
          </span>
        </div>
        {amount !== null && (
          <p className="mt-1 font-display text-[34px] font-extrabold leading-tight tracking-[-0.03em] text-brand lg:text-[40px]">
            RM {amount.toFixed(2)}
          </p>
        )}
        <p className="mt-1 text-sm text-muted">
          Reference: <span data-cy="pledge-reference" className="font-semibold text-ink">{reference}</span>
        </p>

        {/* What happens next */}
        <h2 className="mt-5 border-t border-line pt-5 font-display text-xl font-bold tracking-[-0.02em] text-brand">What happens next</h2>
        <ol className="mt-3 space-y-3">
          {steps.map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>

        {backButton}
      </div>
    </div>
  )
}
