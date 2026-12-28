// Small helpers shared by the admin-only Edge Functions of US05
// (read-expense and expense-report): CORS, JSON answers and "is this an admin?".

import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2'

const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://localhost:4173']
// Browsers send the origin WITHOUT a trailing slash, so drop one if the
// secret has it ("https://x.vercel.app/" would otherwise never match).
const allowedOrigins = [
  ...DEFAULT_ORIGINS,
  ...(Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
]

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? ''
  return {
    'Access-Control-Allow-Origin': allowedOrigins.includes(origin) ? origin : allowedOrigins[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

export function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
  })
}

// Checks the login and the database's own is_admin(), run as the caller.
// An admin gets { asCaller }: a client that acts AS them, so RLS still applies.
// Anyone else gets { refused }: the answer to send back.
export async function requireAdmin(
  req: Request,
): Promise<{ asCaller: SupabaseClient; refused?: undefined } | { asCaller?: undefined; refused: Response }> {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? ''
  // Nothing, or the publishable key: not a user's login
  if (token.split('.').length !== 3) return { refused: json(req, 401, { error: 'unauthorized' }) }

  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  })
  const { data, error } = await asCaller.auth.getUser(token)
  if (error || !data.user) return { refused: json(req, 401, { error: 'unauthorized' }) } // expired or fake

  const { data: isAdmin, error: rpcError } = await asCaller.rpc('is_admin')
  if (rpcError) return { refused: json(req, 500, { error: 'auth_check_failed' }) }
  if (isAdmin !== true) return { refused: json(req, 403, { error: 'forbidden' }) }
  return { asCaller }
}
