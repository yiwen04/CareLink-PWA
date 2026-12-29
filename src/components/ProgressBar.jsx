// A progress bar. progress: from progressTo(). label: what it measures.
// valueText: the value in words, for screen readers. Always write the value beside it too.
// onNavy: yellow, for navy boxes.
export default function ProgressBar({ progress, label, valueText, onNavy = false }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress.bar)}
      aria-valuetext={valueText}
      className={`h-2 overflow-hidden rounded-full ${onNavy ? 'bg-white/15' : 'bg-line'}`}
    >
      <div className={`h-full rounded-full ${onNavy ? 'bg-highlight' : 'bg-primary'}`} style={{ width: `${progress.bar}%` }} />
    </div>
  )
}
