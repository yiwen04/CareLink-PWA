import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import EnlargedQr from './EnlargedQr'
import { paymentDetails } from '../config/payment'
import { accountNumberForCopy } from '../utils/copyText'

// title: heading of the box (Kids Heroes passes e.g. "Transfer RM50 every month to:")
// reference: optional pledge/subscription reference. Only shown where one already exists.
export default function PaymentDetails({ title = 'Transfer to:', reference }) {
  const { bankName, accountName, accountNumber, duitNowQr, duitNowQrFileName, qrShortName } = paymentDetails
  const [enlarged, setEnlarged] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  const showToast = (message) => {
    setToast(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2000)
  }

  // Clipboard can be blocked (e.g. non-secure page), so tell the donor instead of failing silently
  const copyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(accountNumberForCopy(accountNumber))
      showToast('Copied')
    } catch {
      showToast('Could not copy. Please copy it manually.')
    }
  }

  return (
    <div className="rounded-2xl bg-accent p-4 text-brand" data-cy="payment-details">
      <p className="font-semibold">{title}</p>

      <button
        type="button"
        onClick={() => setEnlarged(true)}
        className="mx-auto mt-3 block rounded-xl bg-white p-2"
        aria-label="Enlarge DuitNow QR code"
        data-cy="payment-qr"
      >
        <img src={duitNowQr} alt={`DuitNow QR code for ${qrShortName}`} className="h-48 w-48 object-contain" />
      </button>
      <p className="mt-1 text-center text-sm text-muted">Tap the QR to enlarge</p>

      <a
        href={duitNowQr}
        download={duitNowQrFileName}
        className="mx-auto mt-2 flex min-h-11 w-fit items-center rounded-full border border-primary px-5 font-display text-[15px] font-semibold text-primary transition-colors hover:bg-white"
        data-cy="payment-save-qr"
      >
        Save QR
      </a>

      <dl className="mt-4 space-y-2">
        <div>
          <dt className="text-sm text-muted">Bank</dt>
          <dd className="font-semibold">{bankName}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Account name</dt>
          <dd className="font-semibold">{accountName}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Account number</dt>
          <dd className="flex items-center justify-between gap-3">
            <span className="text-lg font-bold tracking-wide" data-cy="payment-account-number">{accountNumber}</span>
            <button
              type="button"
              onClick={copyAccountNumber}
              className="min-h-11 rounded-full bg-primary px-5 font-display text-[15px] font-semibold text-white transition-colors hover:bg-brand"
              data-cy="payment-copy"
            >
              Copy
            </button>
          </dd>
        </div>
      </dl>

      <p className="mt-3 text-sm text-muted">
        The QR shows {qrShortName}, which is the registered short name of the same account.
      </p>

      {reference && (
        <p className="mt-3 text-sm text-muted" data-cy="payment-reference-note">
          Please put the reference <span className="font-semibold text-ink">{reference}</span> in the
          recipient reference field of your transfer.
        </p>
      )}

      {/* At the end of <body>, so a glass pop-up can't trap it inside its box */}
      {toast &&
        createPortal(
          <div
            role="status"
            className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4 font-sans"
            data-cy="payment-toast"
          >
            <span className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-lg">{toast}</span>
          </div>,
          document.body,
        )}

      {enlarged && (
        <EnlargedQr src={duitNowQr} alt={`DuitNow QR code for ${qrShortName}`} onClose={() => setEnlarged(false)} />
      )}
    </div>
  )
}
