import { formatRM } from '../utils/format'
import { slipMatch } from '../utils/slip'

// Green "Amount matches" or amber "Slip says RM__, expected RM__".
// Shows nothing when the slip has no amount or we don't know what to expect.
export default function SlipMatchBadge({ slipAmount, expected }) {
  const result = slipMatch(slipAmount, expected)
  if (!result) return null

  if (result === 'match') {
    return (
      <p className="mt-3 rounded-xl bg-green-100 px-4 py-2 text-sm font-semibold text-green-800" data-cy="slip-match">
        ✅ Amount matches
      </p>
    )
  }
  return (
    <p role="alert" className="mt-3 rounded-xl bg-needed-bg px-4 py-2 text-sm font-semibold text-needed-text" data-cy="slip-mismatch">
      ⚠️ Slip says {formatRM(slipAmount)}, expected {formatRM(expected)}
    </p>
  )
}
