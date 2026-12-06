import { supabase } from './supabase'

// Ask the read-slip Edge Function to read a receipt, in the background.
// Fire-and-forget: the donor never waits for it and never sees an error.
// If it fails, the row stays 'pending' and an admin can re-read it later.
// type: 'pledge' | 'subscription'
export function requestSlipRead(type, id) {
  supabase.functions.invoke('read-slip', { body: { type, id } }).catch(() => {})
}
