import { useState } from 'react'
import { isPdfReceipt } from '../utils/receipt'

// Shows a receipt: a donor's transfer receipt, or an expense receipt (alt says which).
// Photo → shown on the page (tap to open full size).
// PDF → an "Open receipt" button (opens in a new tab).
// url is a short-lived signed link from usePledge.
export default function ReceiptPreview({ path, url, error, alt = "Donor's transfer receipt" }) {
  const [imageFailed, setImageFailed] = useState(false)

  if (!path) {
    return (
      <p className="rounded-[22px] bg-white p-5 text-muted" data-cy="receipt-none">
        No receipt uploaded. Check your bank statement for a matching transfer.
      </p>
    )
  }

  if (error) {
    return (
      <p role="alert" className="rounded-[22px] bg-urgent-bg p-5 text-urgent-text" data-cy="receipt-error">
        {error}
      </p>
    )
  }

  // rel="noopener noreferrer": the new tab can't reach back into this page
  const openLink = (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-primary bg-white px-4 font-display font-semibold text-primary transition-colors hover:bg-accent"
      data-cy="receipt-open"
    >
      <span aria-hidden="true">📄</span> Open receipt
    </a>
  )

  // PDFs, or a picture that couldn't be shown: give a link instead
  if (isPdfReceipt(path) || imageFailed) return openLink

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="block" data-cy="receipt-image">
      <img
        src={url}
        alt={alt}
        onError={() => setImageFailed(true)}
        className="max-h-96 w-full rounded-[22px] bg-white object-contain p-2 lg:max-h-[80vh]"
      />
      <span className="mt-1.5 block text-center text-sm text-muted">Tap to open full size</span>
    </a>
  )
}
