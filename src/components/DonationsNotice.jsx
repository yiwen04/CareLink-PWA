// Loading and error messages for the donor's donations
// (used by My donations and the Donation history page).
export default function DonationsNotice({ error, onRetry }) {
  if (!error) {
    return (
      <p className="max-w-[640px] rounded-[22px] bg-white p-5 text-muted" data-cy="my-donations-loading">
        Loading your donations…
      </p>
    )
  }

  return (
    <div className="max-w-[640px] rounded-[22px] bg-urgent-bg p-5" role="alert" data-cy="my-donations-error">
      <p className="text-urgent-text">{error}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text"
        data-cy="my-donations-retry"
      >
        Try again
      </button>
    </div>
  )
}
