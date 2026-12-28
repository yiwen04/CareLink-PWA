import { useReceiptLink } from '../hooks/useReceiptLink'
import { EXPENSE_BUCKET } from '../lib/expenses'
import ReceiptPreview from './ReceiptPreview'

// The stored receipt of one expense, through a short-lived private link
export default function ExpenseReceipt({ path }) {
  const link = useReceiptLink(path, EXPENSE_BUCKET)

  if (!path) {
    return (
      <p className="rounded-[22px] bg-white p-5 text-muted" data-cy="expense-no-receipt">
        No receipt file. This expense was typed in by hand.
      </p>
    )
  }
  if (link.loading) return <p className="rounded-[22px] bg-white p-5 text-muted">Loading receipt…</p>
  return <ReceiptPreview path={path} url={link.url} error={link.error} alt="Expense receipt" />
}
