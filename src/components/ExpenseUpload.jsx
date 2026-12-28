import { useState } from 'react'
import { uploadExpense } from '../lib/expenses'
import { RECEIPT_TYPES, validateRequiredReceipt } from '../utils/receipt'

// First step of adding an expense: choose the receipt, or type it in by hand.
// The upload starts as soon as a file is chosen. onUploaded(id): the new draft.
export default function ExpenseUpload({ onUploaded, onByHand }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)

  async function choose(e) {
    const file = e.target.files?.[0] ?? null
    e.target.value = '' // so choosing the same file again still counts
    if (!file) return
    const problem = validateRequiredReceipt(file)
    setError(problem)
    if (problem) return
    setUploading(true)
    const result = await uploadExpense(file)
    if (result.id) return onUploaded(result.id)
    setUploading(false)
    setError(result.error)
  }

  return (
    <div className="mt-5 rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8">
      <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-brand">Upload the receipt</h2>
      <p className="mt-1 text-muted">AI fills in the vendor, date, total and category. You check them before they count.</p>
      <p className="mt-4 rounded-xl bg-needed-bg px-4 py-3 font-semibold text-needed-text" data-cy="expense-privacy">
        Cover any child's name before you take the photo.
      </p>

      <label
        className={`mt-4 flex min-h-32 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed px-4 text-center font-display font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
          error ? 'border-urgent-text text-urgent-text' : 'border-primary/50 text-primary hover:bg-accent'
        } ${uploading ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input
          type="file"
          accept={Object.keys(RECEIPT_TYPES).join(',')}
          className="sr-only"
          disabled={uploading}
          onChange={choose}
          aria-describedby="expense-file-hint"
          data-cy="expense-file"
        />
        {uploading ? 'Uploading…' : 'Choose a photo or PDF'}
      </label>
      <p id="expense-file-hint" className="mt-2 text-sm text-muted">
        JPG, PNG, WEBP or PDF, up to 5 MB.
      </p>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="expense-file-error">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onByHand}
        disabled={uploading}
        className="mt-5 min-h-12 w-full rounded-full border-2 border-primary px-4 font-display font-semibold text-primary transition-colors hover:bg-accent disabled:opacity-60"
        data-cy="expense-by-hand"
      >
        No receipt? Type it in by hand
      </button>
    </div>
  )
}
