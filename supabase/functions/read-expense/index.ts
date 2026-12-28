// read-expense: reads an expense receipt with Gemini Vision and fills in the
// vendor, date, total and category of a DRAFT expense (US05). An admin always
// checks and confirms them; this function can never confirm anything.
//
// POST { id: '<uuid>' }. Admins only: 401 without a login, 403 for anyone else.
// Response: { ok: true, vendor, expense_date, total, category } (null = not found)
//       or  { ok: false, error: '<short code>' } when the receipt couldn't be read.
// 404 not_found · 409 not_draft / no_receipt / changed (the draft was saved or
// confirmed while reading: nothing is overwritten).
//
// Secrets: GEMINI_API_KEY, GEMINI_MODEL, optional GEMINI_FALLBACK_MODEL and
// ALLOWED_ORIGINS (all shared with read-slip, nothing new to add).
//
// Deploy with --no-verify-jwt (same as read-slip): the function checks the
// caller's login itself, below.
//
// Logs contain only codes and ids: never the key, the file or what was read.

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { askGemini, FILE_MAX_BYTES, fileMimeType, toBase64 } from '../_shared/gemini.ts'
import { corsHeaders, json, requireAdmin } from '../_shared/http.ts'
import { EXPENSE_PROMPT, EXPENSE_RESPONSE_SCHEMA, foundFields, parseExpense, parseInput } from './expense.ts'

const BUCKET = 'expense-receipts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'POST') return json(req, 405, { error: 'method_not_allowed' })

  // 1. Admins only, checked before anything else
  const { refused } = await requireAdmin(req)
  if (refused) return refused

  const id = parseInput(await req.json().catch(() => null))
  if (!id) return json(req, 400, { error: 'bad_request' })

  // service_role client: the only one that may write ai_raw and read_error.
  // Its database rights are limited to the columns below (see the migration).
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  // 2. Start: only a draft with a receipt. updated_at is remembered, so step 4
  //    can tell if anyone changed the draft in the meantime.
  const { data: row, error: startError } = await db
    .from('expenses')
    .update({ read_status: 'pending', read_error: null })
    .eq('id', id)
    .eq('status', 'draft')
    .not('receipt_path', 'is', null)
    .select('receipt_path, updated_at')
    .maybeSingle()
  if (startError) return json(req, 500, { error: 'load_failed' })
  if (!row) {
    const { data: found, error } = await db.from('expenses').select('status').eq('id', id).maybeSingle()
    if (error) return json(req, 500, { error: 'load_failed' })
    if (!found) return json(req, 404, { error: 'not_found' })
    return json(req, 409, { error: found.status === 'draft' ? 'no_receipt' : 'not_draft' })
  }

  // Saves only if it is still the same untouched draft.
  // Returns 'saved', 'changed' or 'error'.
  const save = async (values: Record<string, unknown>) => {
    const { data, error } = await db
      .from('expenses')
      .update(values)
      .eq('id', id)
      .eq('status', 'draft')
      .eq('updated_at', row.updated_at)
      .select('id')
    if (error) return 'error'
    return data.length === 1 ? 'saved' : 'changed'
  }

  const fail = async (reason: string, raw: unknown = null) => {
    console.error(`read-expense ${id}: ${reason}`)
    const saved = await save({ read_status: 'failed', read_error: reason, ai_raw: raw })
    if (saved === 'changed') return json(req, 409, { error: 'changed' })
    return json(req, 200, { ok: false, error: reason })
  }

  // 3. Read the file
  try {
    const { data: file, error: downloadError } = await db.storage.from(BUCKET).download(row.receipt_path)
    if (downloadError || !file) return await fail('download_failed')
    if (file.size > FILE_MAX_BYTES) return await fail('file_too_large')
    const mimeType = fileMimeType(row.receipt_path, file.type)
    if (!mimeType) return await fail('unsupported_file_type')

    const text = await askGemini({
      apiKey: Deno.env.get('GEMINI_API_KEY'),
      model: Deno.env.get('GEMINI_MODEL'),
      fallbackModel: Deno.env.get('GEMINI_FALLBACK_MODEL'),
      prompt: EXPENSE_PROMPT,
      schema: EXPENSE_RESPONSE_SCHEMA,
      base64: toBase64(new Uint8Array(await file.arrayBuffer())),
      mimeType,
      label: 'read-expense',
    })
    const { fields, isReceipt, raw } = parseExpense(text)
    if (!isReceipt) return await fail('not_a_receipt', raw)
    const found = foundFields(fields)
    if (Object.keys(found).length === 0) return await fail('nothing_found', raw)

    // 4. Save, checking again that it is still the same draft
    const saved = await save({ ...found, ai_raw: raw, read_status: 'done', read_error: null, corrected: false })
    if (saved === 'changed') return json(req, 409, { error: 'changed' })
    if (saved === 'error') return await fail('save_failed')
    return json(req, 200, { ok: true, ...fields })
  } catch (err) {
    return await fail((err instanceof Error ? err.message : 'unknown_error').slice(0, 120))
  }
})
