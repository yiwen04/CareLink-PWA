import { useEffect, useState } from 'react'
import { signReceipt } from '../lib/receiptUrl'

// Admin: a temporary link to one receipt in a private bucket (transfer receipts by default).
// path may be null (no receipt): then nothing is loaded.
// Returns { url, error, loading }.
export function useReceiptLink(path, bucket) {
  const [state, setState] = useState({ url: null, error: null, loading: !!path })

  useEffect(() => {
    if (!path) return
    let ignore = false
    signReceipt(path, bucket).then(({ url, error }) => {
      if (!ignore) setState({ url: url ?? null, error: error ?? null, loading: false })
    })
    return () => {
      ignore = true
    }
  }, [path, bucket])

  return state
}
