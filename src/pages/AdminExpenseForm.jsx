import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ExpenseDetail from '../components/ExpenseDetail'
import ExpenseDraft from '../components/ExpenseDraft'
import ExpenseUpload from '../components/ExpenseUpload'

// Admin: add an expense (/admin/expenses/new) or open one (/admin/expenses/:id).
export default function AdminExpenseForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [byHand, setByHand] = useState(false)
  const [typed, setTyped] = useState({}) // a new expense typed in by hand

  // Back to the list where the expense now is, with a short message
  function handleSaved(expense) {
    const name = expense.vendor ? `“${expense.vendor}”` : 'the expense'
    if (expense.status === 'confirmed') {
      const month = `${expense.expense_date.slice(0, 7)}-01`
      navigate(`/admin/expenses?month=${month}`, { replace: true, state: { message: `Confirmed ${name}.` } })
    } else {
      navigate('/admin/expenses?tab=drafts', { replace: true, state: { message: `Saved ${name} as a draft.` } })
    }
  }

  return (
    <div className={id ? '' : 'max-w-[720px]'}>
      <Link to="/admin/expenses" className="-mt-3 inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
        ← Back to expenses
      </Link>
      <h1 className="mt-1 font-display text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] text-brand lg:text-[40px]">
        {id ? 'Expense' : 'Add expense'}
      </h1>

      {id && (
        // key: start fresh when the address changes to another expense
        <ExpenseDetail
          key={id}
          id={id}
          onSaved={handleSaved}
          onDeleted={() =>
            navigate('/admin/expenses?tab=drafts', { replace: true, state: { message: 'Deleted the expense.' } })
          }
        />
      )}

      {!id && !byHand && (
        <ExpenseUpload
          onUploaded={(newId) => navigate(`/admin/expenses/${newId}`, { replace: true })}
          onByHand={() => setByHand(true)}
        />
      )}

      {!id && byHand && (
        <div className="mt-5">
          <ExpenseDraft typed={typed} setTyped={setTyped} onSaved={handleSaved} />
          <button
            type="button"
            onClick={() => setByHand(false)}
            className="mt-3 min-h-11 font-semibold text-primary underline hover:text-brand"
            data-cy="expense-upload-instead"
          >
            Upload a receipt instead
          </button>
        </div>
      )}
    </div>
  )
}
