import { useState } from 'react'
import { moveToDraft } from '../lib/expenses'
import { formatDate, formatRM } from '../utils/format'
import { formatSlipDate } from '../utils/slip'
import ConfirmSheet from './ConfirmSheet'
import DetailRow from './DetailRow'

// A confirmed expense: read-only. Its one button unlocks it.
// onMoved(expense): it is a draft again.
export default function ExpenseConfirmed({ expense, onMoved }) {
  const [asking, setAsking] = useState(false)
  const [moving, setMoving] = useState(false)
  const [error, setError] = useState(null)

  async function move() {
    setMoving(true)
    const { data, error: moveError } = await moveToDraft(expense.id)
    if (data) return onMoved(data)
    setMoving(false)
    setError(moveError)
  }

  return (
    <div className="space-y-4" data-cy="expense-confirmed">
      <p className="rounded-xl bg-green-100 px-4 py-3 text-green-800">
        ✓ Confirmed on {formatDate(expense.confirmed_at)}. It counts in the report and is locked.
      </p>
      <dl className="rounded-[22px] bg-white px-5 py-1 shadow-[0_8px_24px_rgba(27,35,80,0.07)]">
        <DetailRow label="Vendor">{expense.vendor}</DetailRow>
        <DetailRow label="Receipt date">{formatSlipDate(expense.expense_date)}</DetailRow>
        <DetailRow label="Total">{formatRM(expense.total)}</DetailRow>
        <DetailRow label="Category">{expense.category}</DetailRow>
        {expense.note && <DetailRow label="Note">{expense.note}</DetailRow>}
      </dl>
      <button
        type="button"
        onClick={() => {
          setError(null)
          setAsking(true)
        }}
        className="min-h-12 w-full rounded-full border-2 border-primary bg-white px-4 font-display font-semibold text-primary transition-colors hover:bg-accent"
        data-cy="expense-to-draft"
      >
        Move back to Draft
      </button>

      {asking && (
        <ConfirmSheet
          title="Move back to Draft?"
          action="Move to Draft"
          busyLabel="Moving…"
          busy={moving}
          error={error}
          onCancel={() => setAsking(false)}
          onConfirm={move}
        >
          <p>It leaves the report until you confirm it again. Then you can correct or delete it.</p>
        </ConfirmSheet>
      )}
    </div>
  )
}
