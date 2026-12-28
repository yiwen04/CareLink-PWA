import { useCallback, useEffect, useState } from 'react'
import { getReceipt, issueReceipt, openReceiptPdf } from '../lib/receipts'
import { actionResultMessage } from '../utils/eReceipt'

// Admin: the official e-receipt of ONE confirmed pledge, active Kids Hero or paid monthly gift.
// sourceType: 'pledge' | 'subscription' | 'hero_payment'. id: the donation's row id.
// - issue(): create + email it (no receipt yet, or a retry)
// - resend(): email the same receipt again
// - viewPdf(): open the stored PDF in a new tab
// Only one action runs at a time; `running` says which ('issue' | 'resend' | 'view').
// After issue / resend the receipt is loaded again, so the section is up to date.
// Returns { receipt, loading, error, reload, running, actionError, actionNote, issue, resend, viewPdf }.
export function useEReceipt(sourceType, id) {
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [running, setRunning] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [actionNote, setActionNote] = useState(null) // e.g. "Receipt CL-… emailed to the donor."

  const applyResult = useCallback(({ data, error: loadError }) => {
    if (loadError) setError(loadError)
    else {
      setReceipt(data) // null = no receipt yet
      setError(null)
    }
    setLoading(false)
  }, [])

  // First load; ignore the answer if the admin already left
  useEffect(() => {
    let ignore = false
    getReceipt(sourceType, id).then((result) => {
      if (!ignore) applyResult(result)
    })
    return () => {
      ignore = true
    }
  }, [sourceType, id, applyResult])

  const reload = useCallback(async () => {
    setLoading(true)
    applyResult(await getReceipt(sourceType, id))
  }, [sourceType, id, applyResult])

  const send = useCallback(
    async (resend) => {
      setRunning(resend ? 'resend' : 'issue')
      setActionError(null)
      setActionNote(null)
      const result = await issueReceipt(sourceType, id, { resend })
      if (result.error) setActionError(result.error)
      else setActionNote(actionResultMessage(result.data))
      applyResult(await getReceipt(sourceType, id)) // refresh the section either way
      setRunning(null)
    },
    [sourceType, id, applyResult]
  )

  const issue = useCallback(() => send(false), [send])
  const resend = useCallback(() => send(true), [send])

  const viewPdf = useCallback(async () => {
    if (!receipt?.pdf_path) return
    setRunning('view')
    setActionError(null)
    const { error: openError } = await openReceiptPdf(receipt.pdf_path)
    if (openError) setActionError(openError)
    setRunning(null)
  }, [receipt])

  return { receipt, loading, error, reload, running, actionError, actionNote, issue, resend, viewPdf }
}
