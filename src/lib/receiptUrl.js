import { supabase } from './supabase'

// How long a receipt link works, in seconds. Short on purpose:
// the bucket is private and the link is like a temporary key.
const RECEIPT_LINK_SECONDS = 600 // 10 minutes

// Make a temporary link to a file in a private bucket: 'receipts' (donors' transfer
// receipts) or 'expense-receipts' (US05). Only admins may read them (storage policies).
// Returns { url } or { error } with a message for the admin.
export async function signReceipt(path, bucket = 'receipts') {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, RECEIPT_LINK_SECONDS)
  if (error) return { error: "Couldn't load the receipt. Refresh the page to try again." }
  return { url: data.signedUrl }
}
