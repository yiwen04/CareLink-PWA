import { useCallback, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { heroPaymentError, monthlyReceiptPath } from '../utils/heroPayment'

const UPLOAD_ERROR = 'We could not upload your receipt. Please try again, or choose a different file.'

// Send this month's receipt: upload the file, then tell the database.
// heroId: the private id from the address of the donor's page.
//
// Retry-safe: when the same file was already uploaded, "Try again" skips the upload.
// The database allows one payment per month, so a retry can never count twice.
//
// Returns { send, sending }. send(file) gives { error: null } or { error, reload }.
export function useSubmitHeroPayment(heroId) {
  const [sending, setSending] = useState(false)
  const uploaded = useRef(null) // the last file that was uploaded: { file, path }

  const send = useCallback(
    async (file) => {
      setSending(true)
      try {
        // 1. Upload (a new file name each time, so a half-finished try is never in the way)
        if (uploaded.current?.file !== file) {
          const path = monthlyReceiptPath(crypto.randomUUID(), file)
          const { error } = await supabase.storage
            .from('receipts')
            .upload(path, file, { contentType: file.type, upsert: false })
          if (error) return { error: UPLOAD_ERROR, reload: false }
          uploaded.current = { file, path }
        }

        // 2. Record it as pending. The database checks everything again.
        const { error } = await supabase.rpc('submit_hero_payment', {
          p_sub_id: heroId,
          p_receipt_path: uploaded.current.path,
        })
        if (error) {
          const { message, reload } = heroPaymentError(error.code)
          return { error: message, reload }
        }
        uploaded.current = null
        return { error: null }
      } finally {
        setSending(false)
      }
    },
    [heroId]
  )

  return { send, sending }
}
