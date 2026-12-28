import { useCallback, useState } from 'react'
import { useExpense } from '../hooks/useExpense'
import { typedAfterReading } from '../utils/expense'
import ExpenseConfirmed from './ExpenseConfirmed'
import ExpenseDraft from './ExpenseDraft'
import ExpenseReceipt from './ExpenseReceipt'
import ReceiptColumns from './ReceiptColumns'

// One stored expense: its receipt beside the form (draft) or the details (confirmed).
export default function ExpenseDetail({ id, onSaved, onDeleted }) {
  const [typed, setTyped] = useState({}) // unsaved changes, see ExpenseDraft
  const [unreachable, setUnreachable] = useState(false) // the AI gave no answer at all

  // A reading ended: keep what was typed in the meantime
  const onRead = useCallback((result, replaceable) => {
    setUnreachable(result.error === 'unreachable')
    if (result.ok) setTyped((now) => typedAfterReading(now, replaceable, result))
  }, [])

  const { expense, setExpense, loading, loadError, reading, readAgain } = useExpense(id, onRead)

  if (loading) return <p className="mt-5 max-w-[640px] rounded-[22px] bg-white p-5 text-muted">Loading expense…</p>
  if (loadError) {
    return (
      <p role="alert" className="mt-5 max-w-[640px] rounded-[22px] bg-urgent-bg p-5 text-urgent-text" data-cy="expense-load-error">
        {loadError}
      </p>
    )
  }

  return (
    <ReceiptColumns title="Receipt" receipt={<ExpenseReceipt path={expense.receipt_path} />}>
      {expense.status === 'confirmed' ? (
        <ExpenseConfirmed expense={expense} onMoved={setExpense} />
      ) : (
        <ExpenseDraft
          expense={expense}
          typed={typed}
          setTyped={setTyped}
          reading={reading}
          unreachable={unreachable}
          readAgain={readAgain}
          onSaved={onSaved}
          onDeleted={onDeleted}
        />
      )}
    </ReceiptColumns>
  )
}
