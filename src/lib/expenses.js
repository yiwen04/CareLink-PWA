import { supabase } from './supabase'
import { expenseError, expenseReceiptPath } from '../utils/expense'
import { RECEIPT_TYPES } from '../utils/receipt'

// Writing expenses (US05). Admins only: the database refuses everyone else.
// The database itself fills in who created an expense and when it was confirmed.

export const EXPENSE_BUCKET = 'expense-receipts'
export const EXPENSE_COLUMNS =
  'id, receipt_path, vendor, expense_date, total, category, note, status, read_status, read_error, corrected, confirmed_at'

// Readings that are still running, by expense id. Kept here and not in a component,
// so going from "new" to the expense's own page doesn't lose or repeat a reading.
const running = new Map()

// Ask the read-expense Edge Function to read a receipt.
// Always resolves: { ok: true, vendor, expense_date, total, category } or { ok: false, error }.
// error 'unreachable': no usable answer, e.g. offline or not deployed yet.
export function readExpense(id) {
  if (!running.has(id)) {
    const reading = supabase.functions
      .invoke('read-expense', { body: { id } })
      .then(async ({ data, error }) => {
        if (!error) return data?.ok === true ? data : { ok: false, error: data?.error ?? 'unreachable' }
        const body = error.context instanceof Response ? await error.context.json().catch(() => null) : null
        return { ok: false, error: body?.error ?? 'unreachable' }
      })
      .catch(() => ({ ok: false, error: 'unreachable' }))
      .finally(() => running.delete(id))
    running.set(id, reading)
  }
  return running.get(id)
}

// The reading in progress for this expense, or undefined
export const runningReading = (id) => running.get(id)

// Store the file, add a draft for it and start the AI reading.
// Returns { id } or { error }.
export async function uploadExpense(file) {
  const path = expenseReceiptPath(RECEIPT_TYPES[file.type])
  const bucket = supabase.storage.from(EXPENSE_BUCKET)
  const { error: uploadError } = await bucket.upload(path, file, { contentType: file.type })
  if (uploadError) return { error: "Couldn't upload the receipt. Check your connection and try again." }

  const { data, error } = await supabase.from('expenses').insert({ receipt_path: path }).select('id').single()
  if (error) {
    await bucket.remove([path]) // don't leave a file that belongs to nothing
    return { error: expenseError(error.code) }
  }
  readExpense(data.id)
  return { id: data.id }
}

// Save a new (id null) or draft expense. status: 'draft' or 'confirmed'.
// Returns { data } or { error }.
export async function saveExpense(id, row, status) {
  const values = { ...row, status }
  const { data, error } = await (id
    ? // Only a draft: a page left open can't change an expense confirmed elsewhere
      supabase.from('expenses').update(values).eq('id', id).eq('status', 'draft').select(EXPENSE_COLUMNS).maybeSingle()
    : supabase.from('expenses').insert(values).select(EXPENSE_COLUMNS).single())
  if (error) return { error: expenseError(error.code) }
  if (!data) return { error: 'This expense was confirmed or deleted in the meantime. Refresh the page to see the latest.' }
  return { data }
}

// Unlock a confirmed expense. Returns { data } or { error }.
export async function moveToDraft(id) {
  const { data, error } = await supabase
    .from('expenses')
    .update({ status: 'draft' })
    .eq('id', id)
    .select(EXPENSE_COLUMNS)
    .maybeSingle()
  if (error) return { error: expenseError(error.code) }
  if (!data) return { error: 'This expense was not found. It may have been deleted.' }
  return { data }
}

// Delete a draft, then its file (the database only allows it in this order).
// Returns {} or { error }.
export async function deleteExpense(expense) {
  const { error } = await supabase.from('expenses').delete().eq('id', expense.id)
  if (error) return { error: expenseError(error.code, "Couldn't delete. Check your connection and try again.") }
  // The expense is gone either way; a leftover file is private and harmless
  if (expense.receipt_path) await supabase.storage.from(EXPENSE_BUCKET).remove([expense.receipt_path])
  return {}
}
