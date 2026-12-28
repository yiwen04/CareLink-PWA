import { useEffect, useState } from 'react'
import { signReceipt } from '../lib/receiptUrl'

// Admin: a temporary link to one transfer receipt in the private bucket.
// path may be null (no receipt): then nothing is loaded.
// Returns { url, error, loading }.
export function useReceiptLink(path) {
  const [state, setState] = useState({ url: null, error: null, loading: !!path })

  useEffect(() => {
    if (!path) return
    let ignore = false
    signReceipt(path).then(({ url, error }) => {
      if (!ignore) setState({ url: url ?? null, error: error ?? null, loading: false })
    })
    return () => {
      ignore = true
    }
  }, [path])

  return state
}
