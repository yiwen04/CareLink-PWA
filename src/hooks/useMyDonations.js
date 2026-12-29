import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { openReceiptPdf } from '../lib/receipts'

// The logged-in donor's pledges, Kids Heroes subscriptions and monthly gifts.
// get_my_donations() (latest version: migration 20261229120000_item_donations.sql) returns only
// rows whose donor_email matches the VERIFIED login email, with safe fields only.
//
// userId: the logged-in user's id, or null (then nothing is loaded).
// Returns { rows, loading, error, retry, downloading, downloadError, downloadReceipt }
export function useMyDonations(userId) {
  // Remember WHICH load a result belongs to, so a stale answer is never shown
  // (e.g. after logging out and in as someone else).
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ key: null, rows: [], error: null })
  const [downloading, setDownloading] = useState(null) // row id being opened
  const [downloadError, setDownloadError] = useState(null) // { id, message }

  const key = userId ? `${userId}:${attempt}` : null

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    const thisKey = `${userId}:${attempt}`
    supabase.rpc('get_my_donations').then(({ data, error }) => {
      if (cancelled) return
      setResult({
        key: thisKey,
        rows: error ? [] : (data ?? []),
        error: error ? "Couldn't load your donations. Check your connection and try again." : null,
      })
    })
    return () => {
      cancelled = true
    }
  }, [userId, attempt])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  // Open the e-receipt PDF through a short-lived signed link.
  // The storage policy only allows the donor's OWN receipts.
  const downloadReceipt = useCallback(async (row) => {
    if (!row?.receipt_pdf_path) return
    setDownloading(row.id)
    setDownloadError(null)
    const { error } = await openReceiptPdf(row.receipt_pdf_path)
    if (error) setDownloadError({ id: row.id, message: error })
    setDownloading(null)
  }, [])

  const current = key !== null && result.key === key
  return {
    rows: current ? result.rows : [],
    loading: key !== null && !current,
    error: current ? result.error : null,
    retry,
    downloading,
    downloadError,
    downloadReceipt,
  }
}
