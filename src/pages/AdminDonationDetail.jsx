import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { usePledge } from '../hooks/usePledge'
import { usePledgeDecision } from '../hooks/usePledgeDecision'
import DetailRow from '../components/DetailRow'
import ReceiptColumns from '../components/ReceiptColumns'
import ReceiptPreview from '../components/ReceiptPreview'
import SlipDetailsCard from '../components/SlipDetailsCard'
import ConfirmPledgeSheet from '../components/ConfirmPledgeSheet'
import DeclinePledgeSheet from '../components/DeclinePledgeSheet'
import RedirectPledgeSheet from '../components/RedirectPledgeSheet'
import EReceiptCard from '../components/EReceiptCard'
import DeliveryCard from '../components/DeliveryCard'
import ReceiveOfferSheet from '../components/ReceiveOfferSheet'
import RejectOfferSheet from '../components/RejectOfferSheet'
import { issueReceipt } from '../lib/receipts'
import { approvalMessage, canHaveReceipt } from '../utils/eReceipt'
import { useAvailability } from '../hooks/useAvailability'
import { formatDate, formatRM, pledgeAmount } from '../utils/format'
import { progressAfterConfirm } from '../utils/pledgeProgress'
import { confirmCheck } from '../utils/pledgeLimits'
import { isItemPledge } from '../utils/delivery'

// What to say when a pledge is no longer waiting
const doneText = {
  confirmed: 'This donation was already confirmed.',
  rejected: 'This donation was already declined.',
  redirected: 'This donation was redirected to the General Fund.',
}

// The same for an item offer (US13): 'confirmed' is shown as Received
const offerDoneText = {
  confirmed: 'This item was marked as received.',
  rejected: 'This offer was rejected.',
}

const doneVerb = { confirmed: 'Confirmed', rejected: 'Declined', redirected: 'Redirected' }

// Admin: one pledge in full, with its receipt, and Confirm / Decline.
export default function AdminDonationDetail() {
  const { id } = useParams() // from the address /admin/donations/:id
  const navigate = useNavigate()
  // Opened from the Recent tab? Then "Back" returns there. Only admin paths are accepted.
  const from = useLocation().state?.back
  const backTo = typeof from === 'string' && from.startsWith('/admin/') ? from : '/admin/donations'
  const { pledge, receiptUrl, receiptError, loading, loadError } = usePledge(id)
  const { decide, deciding, decisionError, clearError } = usePledgeDecision(id)
  const [sheet, setSheet] = useState(null) // which sheet is open: null, 'confirm', 'decline' or 'redirect'
  const [issuing, setIssuing] = useState(false) // making the e-receipt right after approving
  // Needed / confirmed totals for this pledge's item (waits until the pledge has loaded)
  const { availability } = useAvailability(pledge?.wishlist_item_id)

  function openSheet(name) {
    clearError()
    setSheet(name)
  }

  // status: 'confirmed', 'rejected' or 'redirected'
  async function handleDecision(status) {
    const ok = await decide(status)
    if (!ok) return // error is shown inside the sheet; it stays open

    // Goods never get an e-receipt, so issueReceipt is not called for them
    if (isItemPledge(pledge)) {
      const message =
        status === 'confirmed'
          ? `Marked ${pledge.donor_name}'s item as received.`
          : `Rejected ${pledge.donor_name}'s offer.`
      navigate('/admin/donations', { replace: true, state: { message } })
      return
    }

    let message = `${doneVerb[status]} ${pledge.donor_name}'s donation.`
    // Confirmed / redirected: issue the e-receipt now. The approval is already
    // saved, so a receipt problem never undoes it: the message just says so,
    // and the admin can press "Issue receipt" on this page later.
    if (status !== 'rejected') {
      setIssuing(true)
      message = approvalMessage(await issueReceipt('pledge', pledge.id))
      setIssuing(false)
    }

    // Back to the list with a message. replace: Back won't return to this pledge.
    navigate('/admin/donations', { replace: true, state: { message } })
  }

  const backLink = (
    <Link to={backTo} className="-mt-3 inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
      ← Back to donations
    </Link>
  )

  if (loading) {
    return (
      <div>
        {backLink}
        <p className="mt-3 max-w-[640px] rounded-[22px] bg-white p-5 text-muted">Loading donation…</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div>
        {backLink}
        <p role="alert" className="mt-3 max-w-[640px] rounded-[22px] bg-urgent-bg p-5 text-urgent-text" data-cy="donation-load-error">
          {loadError}
        </p>
      </div>
    )
  }

  const item = pledge.wishlist_items
  const isItem = isItemPledge(pledge) // the donor sends the item: no money, slip or e-receipt
  const amount = isItem ? null : pledgeAmount(pledge.qty, item?.unit_price)
  const isPending = pledge.status === 'pending'
  const progress = item ? progressAfterConfirm(item, pledge.qty) : null
  // Would confirming push the confirmed total above the amount needed?
  const check = confirmCheck(availability, pledge.qty)
  const canRedirect = check.exceeds && pledge.allow_general_fund && !isItem

  return (
    <div>
      {backLink}
      <h1 className="mt-1 font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">Check donation</h1>

      {/* Already handled (e.g. by another admin): no buttons */}
      {!isPending && (
        <p className="mt-4 rounded-xl bg-accent px-4 py-3 text-brand" data-cy="donation-done">
          {(isItem ? offerDoneText : doneText)[pledge.status] ?? 'This donation is no longer waiting.'}
        </p>
      )}

      <ReceiptColumns
        details={
          <dl className="rounded-[22px] bg-white shadow-[0_8px_24px_rgba(27,35,80,0.07)] px-5 py-1" data-cy="donation-details">
            <DetailRow label={isItem ? 'Item offer' : 'Pledge'}>
              {item?.name ?? 'Unknown item'} × {pledge.qty}
            </DetailRow>
            {amount !== null && <DetailRow label="Amount">{formatRM(amount)}</DetailRow>}
            {check.known && (
              <DetailRow label="Item totals">
                <span data-cy="donation-needed-confirmed">
                  Needed {check.needed} / Confirmed {check.confirmed}
                </span>
              </DetailRow>
            )}
            <DetailRow label="Submitted">{formatDate(pledge.created_at)}</DetailRow>
            <DetailRow label="Donor">{pledge.donor_name}</DetailRow>
            <DetailRow label="Email">
              <a href={`mailto:${pledge.donor_email}`} className="text-primary underline">
                {pledge.donor_email}
              </a>
            </DetailRow>
            <DetailRow label="Phone">
              {pledge.donor_phone ? (
                <a href={`tel:${pledge.donor_phone.replace(/\s/g, '')}`} className="text-primary underline">
                  {pledge.donor_phone}
                </a>
              ) : (
                <span className="font-normal text-muted">Not given</span>
              )}
            </DetailRow>
          </dl>
        }
        title={isItem ? 'Delivery details' : undefined}
        receipt={
          isItem ? (
            <DeliveryCard pledge={pledge} />
          ) : (
            <ReceiptPreview path={pledge.receipt_path} url={receiptUrl} error={receiptError} />
          )
        }
      >
        {!isItem && (
          <SlipDetailsCard type="pledge" id={pledge.id} expected={amount} hasReceipt={!!pledge.receipt_path} />
        )}

        {/* Official e-receipt: only once confirmed or redirected */}
        {canHaveReceipt('pledge', pledge.status, pledge.pledge_type) && (
          <EReceiptCard sourceType="pledge" id={pledge.id} donorEmail={pledge.donor_email} />
        )}

        {/* Over the amount needed: Confirm is off. Decline, or redirect if the donor allowed it. */}
        {isPending && check.exceeds && (
          <p role="alert" className="rounded-xl bg-urgent-bg px-4 py-3 text-urgent-text" data-cy="donation-exceeds">
            This would exceed the amount needed.{' '}
            {canRedirect
              ? 'The donor allowed the General Fund, so you can redirect it.'
              : `You can only ${isItem ? 'reject' : 'decline'} it.`}
          </p>
        )}

        {/* Actions (Figma: Confirm filled, Decline red outline) */}
        {isPending && (
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => openSheet('confirm')}
              disabled={check.exceeds}
              className="min-h-12 rounded-full px-3 font-display font-semibold bg-primary text-white transition-colors hover:bg-brand disabled:opacity-40 disabled:hover:bg-primary"
              data-cy="donation-confirm"
            >
              {isItem ? 'Mark as received' : 'Confirm'}
            </button>
            <button
              type="button"
              onClick={() => openSheet('decline')}
              className="min-h-12 rounded-full px-3 font-display font-semibold border-2 border-urgent-text bg-white text-urgent-text transition-colors hover:bg-urgent-bg"
              data-cy="donation-decline"
            >
              {isItem ? 'Reject' : 'Decline'}
            </button>
            {canRedirect && (
              <button
                type="button"
                onClick={() => openSheet('redirect')}
                className="col-span-2 min-h-12 rounded-full px-3 font-display font-semibold border-2 border-primary bg-white text-primary transition-colors hover:bg-accent"
                data-cy="donation-redirect"
              >
                Redirect to General Fund
              </button>
            )}
          </div>
        )}
      </ReceiptColumns>

      {isItem && sheet === 'confirm' && (
        <ReceiveOfferSheet
          pledge={pledge}
          progress={progress}
          busy={deciding}
          error={decisionError}
          onCancel={() => setSheet(null)}
          onConfirm={() => handleDecision('confirmed')}
        />
      )}

      {isItem && sheet === 'decline' && (
        <RejectOfferSheet
          pledge={pledge}
          busy={deciding}
          error={decisionError}
          onCancel={() => setSheet(null)}
          onConfirm={() => handleDecision('rejected')}
        />
      )}

      {!isItem && sheet === 'confirm' && (
        <ConfirmPledgeSheet
          pledge={pledge}
          amount={amount}
          progress={progress}
          busy={deciding || issuing}
          busyLabel={issuing ? 'Sending receipt…' : undefined}
          error={decisionError}
          onCancel={() => setSheet(null)}
          onConfirm={() => handleDecision('confirmed')}
        />
      )}

      {sheet === 'redirect' && (
        <RedirectPledgeSheet
          pledge={pledge}
          amount={amount}
          busy={deciding || issuing}
          busyLabel={issuing ? 'Sending receipt…' : undefined}
          error={decisionError}
          onCancel={() => setSheet(null)}
          onRedirect={() => handleDecision('redirected')}
        />
      )}

      {!isItem && sheet === 'decline' && (
        <DeclinePledgeSheet
          pledge={pledge}
          busy={deciding}
          error={decisionError}
          onCancel={() => setSheet(null)}
          onDecline={() => handleDecision('rejected')}
        />
      )}
    </div>
  )
}
