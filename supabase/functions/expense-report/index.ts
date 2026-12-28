// expense-report: makes the monthly report PDF (US05).
//
// POST { month: '2026-12-01' }. Admins only: 401 without a login, 403 for anyone
// else. Response: the PDF itself. It is made fresh each time and never stored,
// from the same get_monthly_report the Reports page shows.
//
// No service_role key here: the totals are asked for AS the admin, so the
// database checks them too. Needs no secrets except optional ALLOWED_ORIGINS.
//
// Deploy with --no-verify-jwt (same as read-slip): the function checks the
// caller's login itself, below.

import { corsHeaders, json, requireAdmin } from '../_shared/http.ts'
import { buildReportPdf } from './pdf.ts'
import { type MonthlyReport, parseMonth } from './report.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'POST') return json(req, 405, { error: 'method_not_allowed' })

  const { asCaller, refused } = await requireAdmin(req)
  if (refused) return refused

  const month = parseMonth(await req.json().catch(() => null))
  if (!month) return json(req, 400, { error: 'bad_request' })

  const { data, error } = await asCaller.rpc('get_monthly_report', { p_month: month })
  if (error?.code === 'CL010') return json(req, 400, { error: 'future_month' })
  if (error || !data) {
    console.error(`expense-report ${month}: ${error?.code ?? 'no data'}`)
    return json(req, 500, { error: 'report_failed' })
  }

  try {
    const pdf = await buildReportPdf(data as MonthlyReport, new Date().toISOString())
    return new Response(pdf as BodyInit, {
      headers: { ...corsHeaders(req), 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' },
    })
  } catch (err) {
    console.error(`expense-report ${month}: ${err instanceof Error ? err.message : 'pdf failed'}`)
    return json(req, 500, { error: 'pdf_failed' })
  }
})
