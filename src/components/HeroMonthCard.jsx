import { useState } from 'react'
import BottomSheet from './BottomSheet'
import MonthStatusChip from './MonthStatusChip'
import PaymentDetails from './PaymentDetails'
import ReceiptUpload from './ReceiptUpload'
import { useSubmitHeroPayment } from '../hooks/useSubmitHeroPayment'
import { formatHeroAmount } from '../utils/heroAmount'
import { currentMonth, monthName } from '../utils/heroMonths'
import { validateReceipt, validateRequiredReceipt } from '../utils/receipt'

const BUTTON =
  'flex min-h-12 w-full items-center justify-center rounded-full px-4 text-center font-display font-semibold transition-colors disabled:opacity-60'
const PRIMARY = `${BUTTON} bg-primary text-white hover:bg-brand disabled:hover:bg-primary`
const SECONDARY = `${BUTTON} border-2 border-primary text-primary hover:bg-accent`

// The text under the title for each status
function explanation(hero, month) {
  switch (hero.month_status) {
    case 'paid':
      return `Thank you! Your ${month} gift is confirmed.`
    case 'pending':
      return "We're checking your receipt. This changes to Paid once the home confirms it."
    case 'not_paid':
      return "Transfer this month's gift, then send us the receipt."
    case 'rejected':
      return "We couldn't match your last receipt to a transfer. Please check it and send it again."
    case 'not_tracked': {
      const first = monthName(hero.tracking_from)
      return first ? `Nothing to send this month. Your next gift is for ${first}.` : 'Nothing to send this month.'
    }
    default:
      return "We couldn't load this month's status."
  }
}

// "This month" on the donor's Kids Hero page (active heroes only).
// Transfer details and the upload show only when there is something to send,
// so nobody transfers twice.
// hero: from get_hero_status. onReload: fetch the hero again (returns a promise).
export default function HeroMonthCard({ heroId, hero, onReload }) {
  const { send, sending } = useSubmitHeroPayment(heroId)
  const [receipt, setReceipt] = useState(null)
  const [receiptError, setReceiptError] = useState(null)
  const [sendError, setSendError] = useState(null)
  const [showTransfer, setShowTransfer] = useState(false)
  const [reloading, setReloading] = useState(false)

  const status = hero.month_status
  const month = monthName(currentMonth())
  const canSend = status === 'not_paid' || status === 'rejected'
  const known = canSend || ['paid', 'pending', 'not_tracked'].includes(status)
  const busy = sending || reloading

  async function reload() {
    setReloading(true)
    await onReload()
    setReloading(false)
  }

  function chooseReceipt(file) {
    setReceipt(file)
    setReceiptError(validateReceipt(file))
    setSendError(null)
  }

  async function handleSubmit(e) {
    e.preventDefault() // stop the browser reloading the page
    const problem = validateRequiredReceipt(receipt)
    setReceiptError(problem)
    if (problem) return

    setSendError(null)
    const result = await send(receipt)
    setSendError(result.error)
    if (!result.error) setReceipt(null)
    // Sent, or refused because this page is out of date: show the latest status
    if (!result.error || result.reload) await reload()
  }

  return (
    <section
      aria-labelledby="hero-month-title"
      className="mt-5 rounded-2xl border border-line p-4 md:p-5"
      data-cy="hero-month"
      data-status={status ?? 'unknown'}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="hero-month-title" className="font-display text-xl font-bold tracking-[-0.02em] text-brand">
            This month
          </h2>
          <p className="text-sm text-muted">{month}</p>
        </div>
        <MonthStatusChip status={status} cy="hero-month-status" />
      </div>

      <p className="mt-3">{explanation(hero, month)}</p>

      {sendError && (
        <p role="alert" className="mt-3 rounded-xl bg-urgent-bg px-4 py-3 font-semibold text-urgent-text" data-cy="hero-month-error">
          {sendError}
        </p>
      )}

      {canSend && (
        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4" data-cy="hero-month-form">
          <button type="button" onClick={() => setShowTransfer(true)} className={SECONDARY} data-cy="hero-show-transfer">
            See transfer details
          </button>
          <ReceiptUpload file={receipt} onChange={chooseReceipt} error={receiptError} disabled={busy} required />
          <button type="submit" disabled={busy} className={PRIMARY} data-cy="hero-month-send">
            {busy ? 'Sending…' : "Send this month's receipt"}
          </button>
        </form>
      )}

      {!known && (
        <button type="button" onClick={reload} disabled={busy} className={`${SECONDARY} mt-4`} data-cy="hero-month-retry">
          {busy ? 'Trying…' : 'Try again'}
        </button>
      )}

      {showTransfer && (
        <BottomSheet title="Transfer details" onClose={() => setShowTransfer(false)}>
          <PaymentDetails
            title={`Transfer ${formatHeroAmount(hero.amount)} for ${month} to:`}
            reference={heroId.slice(0, 8).toUpperCase()}
          />
        </BottomSheet>
      )}
    </section>
  )
}
