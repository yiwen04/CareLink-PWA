// One part of a page could not load, while the rest still shows.
// relative z-10: "Try again" stays clickable on a card that is a link as a whole.
export default function PartError({ message, onRetry, cy }) {
  return (
    <div className="relative z-10 mt-3 rounded-[14px] bg-urgent-bg p-4" role="alert" data-cy={cy}>
      <p className="text-urgent-text">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 min-h-11 rounded-full border border-urgent-text px-4 font-display text-sm font-semibold text-urgent-text"
      >
        Try again
      </button>
    </div>
  )
}
