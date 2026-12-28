// What the AI reading is doing, above the form.
// state: 'reading', 'check', 'failed', 'unfinished' or null (nothing to say).
const NOTICES = {
  reading: { tone: 'bg-accent text-brand', text: 'Reading receipt… You can start typing: what you type is kept.' },
  check: { tone: 'bg-needed-bg text-needed-text', text: 'Check these. AI filled in the marked fields, and it can be wrong.' },
  failed: { tone: 'bg-urgent-bg text-urgent-text', text: "We couldn't read this receipt. Please type the details." },
  unfinished: { tone: 'bg-needed-bg text-needed-text', text: 'This receipt has not been read. Type the details, or press Read again.' },
}

export default function ExpenseReadNotice({ state, notReceipt }) {
  const notice = NOTICES[state]
  return (
    // Always on the page, so screen readers hear when the text changes.
    // mb-0: no empty gap in the form while there is nothing to say.
    <div role="status" className={notice ? '' : 'mb-0'} data-cy="expense-read-notice" data-state={state ?? 'none'}>
      {notice && (
        <p className={`rounded-xl px-4 py-3 ${notice.tone}`}>
          {state === 'failed' && notReceipt && "This doesn't look like a receipt. "}
          {notice.text}
        </p>
      )}
    </div>
  )
}
