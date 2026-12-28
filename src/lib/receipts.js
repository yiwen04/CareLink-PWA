import { supabase } from './supabase'
import { receiptErrorMessage } from '../utils/eReceipt'

// Official e-receipts (US04). issueReceipt / getReceipt are for admins only.
// openReceiptPdf is shared: admins can open any receipt, and a logged-in donor
// can open only their own (storage policy "Donors read own e-receipts", US07).
// The receipt itself is made by the 'issue-receipt' Edge Function (it needs
// secret keys, so it can never run in the browser). This file only asks it,
// reads the result, and opens the stored PDF.

const BUCKET = 'e-receipts'
const PDF_LINK_SECONDS = 60 // short on purpose: the bucket is private
const COLUMNS =
  'receipt_no, donor_email, email_status, email_error, sent_count, last_sent_at, pdf_path, issued_at'

// The column that points at each kind of donation
const ID_COLUMN = { pledge: 'pledge_id', subscription: 'subscription_id', hero_payment: 'hero_payment_id' }

// Create (or reuse) the receipt for one donation and email it.
// sourceType: 'pledge' | 'subscription' | 'hero_payment' (a monthly gift). resend: email it again even if it was sent.
// Returns { data: { receipt_no, email_status, email_error, pdf_path } }
//      or { error: '<friendly message>', status: <HTTP status or null> }.
export async function issueReceipt(sourceType, id, { resend = false } = {}) {
  try {
    const { data, error } = await supabase.functions.invoke('issue-receipt', {
      body: { source_type: sourceType, id, resend },
    })
    if (!error) return { data }

    // A non-2xx answer: error.context is the Response, so read its status and
    // { error } code. No context = the request never got an answer (network).
    const response = error.context instanceof Response ? error.context : null
    const status = response?.status ?? null
    let code = null
    try {
      code = (await response?.json())?.error ?? null
    } catch {
      // no JSON body: the status alone is enough
    }
    return { error: receiptErrorMessage(status, code), status }
  } catch {
    return { error: receiptErrorMessage(null), status: null }
  }
}

// The receipt row of one donation, or null if it has none yet.
// Returns { data } or { error }.
export async function getReceipt(sourceType, id) {
  const { data, error } = await supabase
    .from('donation_receipts')
    .select(COLUMNS)
    .eq(ID_COLUMN[sourceType], id)
    .maybeSingle()
  if (error) return { error: "Couldn't load the receipt. Check your connection and try again." }
  return { data }
}

// Open the receipt PDF in a new tab through a 60-second signed link.
// The tab is opened FIRST (still inside the click), then pointed at the link:
// browsers block tabs opened after waiting for the network.
// Returns { error } with a message, or {} if it worked.
export async function openReceiptPdf(pdfPath) {
  const tab = window.open('', '_blank')
  if (tab) tab.opener = null // the new tab can't control this page

  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(pdfPath, PDF_LINK_SECONDS)
  if (error || !data?.signedUrl) {
    tab?.close()
    return { error: "Couldn't open the PDF. Try again in a moment." }
  }

  if (tab) tab.location.href = data.signedUrl
  else window.location.assign(data.signedUrl) // pop-ups blocked: open it here instead
  return {}
}
