// "Draft" or "✓ Confirmed"
export default function ExpenseStatusChip({ status }) {
  const draft = status === 'draft'
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${
        draft ? 'bg-needed-bg text-needed-text' : 'bg-green-100 text-green-800'
      }`}
    >
      {draft ? 'Draft' : '✓ Confirmed'}
    </span>
  )
}
