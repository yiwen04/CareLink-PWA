import { useState } from 'react'
import { useDuplicateExpense } from '../hooks/useDuplicateExpense'
import { deleteExpense, saveExpense } from '../lib/expenses'
import { AI_FIELDS, hasTypedValues, toFormValues, validateExpense } from '../utils/expense'
import ConfirmSheet from './ConfirmSheet'
import ExpenseFields from './ExpenseFields'
import ExpenseReadNotice from './ExpenseReadNotice'

const OUTLINE =
  'min-h-12 rounded-full border-2 px-3 font-display font-semibold transition-colors disabled:opacity-60'

function noticeFor(expense, reading, fromAi) {
  if (reading) return 'reading'
  if (!expense?.receipt_path) return null
  if (expense.read_status === 'failed') return 'failed'
  if (expense.read_status === 'pending') return 'unfinished' // e.g. the page was closed, or the AI can't be reached
  return fromAi.length > 0 ? 'check' : null
}

// The form for a new (expense null) or draft expense, with its buttons.
// typed: only the fields changed on this page. The rest comes from the database, so
// values the AI just saved appear by themselves and typed ones are never lost.
// onSaved(expense), onDeleted(): leave the page.
export default function ExpenseDraft({ expense, typed, setTyped, reading, unreachable, readAgain, onSaved, onDeleted }) {
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(null) // 'draft' or 'confirmed' while saving
  const [saveError, setSaveError] = useState(null)
  const [sheet, setSheet] = useState(null) // 'delete' or 'read'
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  const values = { ...toFormValues(expense), ...typed }
  const fromAi =
    expense?.read_status === 'done' && !expense.corrected
      ? AI_FIELDS.filter((field) => expense[field] != null && !(field in typed))
      : []
  const checked = validateExpense(values)
  const duplicate = useDuplicateExpense(checked.row, expense?.id)
  const busy = saving !== null || deleting

  function change(name, value) {
    setTyped((t) => ({ ...t, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }

  async function save(status) {
    setSaveError(null)
    const { errors: found, row } = validateExpense(values, { confirm: status === 'confirmed' })
    setErrors(found)
    const firstWrong = Object.keys(found)[0]
    if (firstWrong) {
      document.getElementById(`expense-${firstWrong}`)?.focus()
      return
    }
    setSaving(status)
    const { data, error } = await saveExpense(expense?.id, row, status)
    if (data) return onSaved(data)
    setSaving(null)
    setSaveError(error)
  }

  async function remove() {
    setDeleting(true)
    const { error } = await deleteExpense(expense)
    if (!error) return onDeleted()
    setDeleting(false)
    setDeleteError(error)
  }

  function startReading() {
    setSheet(null)
    setErrors({})
    readAgain(typed)
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!busy) save('confirmed')
      }}
      className="space-y-5 rounded-[28px] bg-white p-5 shadow-[0_16px_40px_rgba(27,35,80,0.12)] md:p-8"
      data-cy="expense-form"
    >
      <ExpenseReadNotice
        state={unreachable && !reading ? 'failed' : noticeFor(expense, reading, fromAi)}
        notReceipt={expense?.read_error === 'not_a_receipt'}
      />
      <ExpenseFields values={values} errors={errors} fromAi={fromAi} onChange={change} />

      {duplicate && (
        <p role="status" className="rounded-xl bg-needed-bg px-4 py-3 text-needed-text" data-cy="expense-duplicate">
          Possible duplicate: another {duplicate.status === 'draft' ? 'draft' : 'confirmed expense'} has the same vendor, date
          and total.{' '}
          <a
            href={`/admin/expenses/${duplicate.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            Open it
          </a>
        </p>
      )}
      {saveError && (
        <p role="alert" className="rounded-xl bg-urgent-bg px-4 py-3 text-sm text-urgent-text" data-cy="expense-save-error">
          {saveError}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="submit"
          disabled={busy}
          className="min-h-12 rounded-full bg-primary px-3 font-display font-semibold text-white transition-colors hover:bg-brand disabled:opacity-60"
          data-cy="expense-confirm"
        >
          {saving === 'confirmed' ? 'Confirming…' : 'Confirm'}
        </button>
        <button
          type="button"
          onClick={() => save('draft')}
          disabled={busy}
          className={`${OUTLINE} border-primary text-primary hover:bg-accent`}
          data-cy="expense-save-draft"
        >
          {saving === 'draft' ? 'Saving…' : 'Save as draft'}
        </button>
        {expense?.receipt_path && (
          <button
            type="button"
            onClick={() => (hasTypedValues(expense, typed) ? setSheet('read') : startReading())}
            disabled={busy || reading}
            className={`${OUTLINE} border-primary text-primary hover:bg-accent`}
            data-cy="expense-read-again"
          >
            {reading ? 'Reading…' : 'Read again'}
          </button>
        )}
        {expense && (
          <button
            type="button"
            onClick={() => setSheet('delete')}
            disabled={busy}
            className={`${OUTLINE} border-urgent-text text-urgent-text hover:bg-urgent-bg`}
            data-cy="expense-delete"
          >
            Delete
          </button>
        )}
      </div>
      <p className="text-sm text-muted">Only confirmed expenses count in the report.</p>

      {sheet === 'read' && (
        <ConfirmSheet title="Read the receipt again?" action="Read again" onCancel={() => setSheet(null)} onConfirm={startReading}>
          <p>The values AI finds will replace what you typed. Your note stays.</p>
        </ConfirmSheet>
      )}
      {sheet === 'delete' && (
        <ConfirmSheet
          title="Delete this expense?"
          action="Delete"
          busyLabel="Deleting…"
          danger
          busy={deleting}
          error={deleteError}
          onCancel={() => setSheet(null)}
          onConfirm={remove}
        >
          <p>The draft{expense.receipt_path ? ' and its receipt file' : ''} will be removed.</p>
          <p className="font-semibold text-urgent-text">This can't be undone.</p>
        </ConfirmSheet>
      )}
    </form>
  )
}
