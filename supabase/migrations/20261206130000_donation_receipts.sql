-- US04: e-receipts for confirmed donations (step 2: database only).
-- One receipt per pledge or subscription, numbered CL-YYYY-NNNNNN,
-- restarting at 000001 every year (Asia/Kuala_Lumpur time).
-- Only the Edge Function (service_role) creates or updates receipts;
-- admins can read them. Receipt PDFs live in a NEW private bucket
-- 'e-receipts'. The existing 'receipts' bucket (donor transfer slips)
-- is not touched.
-- Safe to re-run.

-- 1. Per-year counter used to hand out receipt numbers
create table if not exists public.receipt_counters (
  year integer primary key check (year between 2000 and 9999),
  last_seq integer not null default 0 check (last_seq >= 0)
);

-- RLS on with NO policies = anon/authenticated can do nothing.
-- Only service_role (which bypasses RLS) and the security definer
-- function below touch this table.
alter table public.receipt_counters enable row level security;
revoke all on public.receipt_counters from anon, authenticated;

-- 2. Receipts
create table if not exists public.donation_receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  receipt_year integer not null check (receipt_year between 2000 and 9999),
  receipt_seq integer not null check (receipt_seq > 0),
  source_type text not null check (source_type in ('pledge', 'subscription')),
  pledge_id uuid references public.pledges(id),
  subscription_id uuid references public.subscriptions(id),
  donor_name text not null check (char_length(donor_name) between 1 and 100),
  donor_email text not null check (char_length(donor_email) between 3 and 200),
  amount numeric(10,2) not null check (amount > 0),
  description text not null check (char_length(description) between 1 and 300),
  issued_at timestamptz not null default now(),
  pdf_path text check (pdf_path is null or char_length(pdf_path) <= 300),
  email_status text not null default 'pending'
    check (email_status in ('pending', 'sent', 'failed')),
  email_error text check (email_error is null or char_length(email_error) <= 1000),
  sent_count integer not null default 0 check (sent_count >= 0),
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),

  constraint donation_receipts_year_seq_key unique (receipt_year, receipt_seq),
  constraint donation_receipts_pledge_key unique (pledge_id),
  constraint donation_receipts_subscription_key unique (subscription_id),

  -- Exactly one source, and it matches source_type
  constraint donation_receipts_source_check check (
    (source_type = 'pledge'
      and pledge_id is not null and subscription_id is null)
    or
    (source_type = 'subscription'
      and subscription_id is not null and pledge_id is null)
  ),

  -- receipt_no must agree with year + seq (e.g. 2026 + 123 -> CL-2026-000123)
  constraint donation_receipts_no_format_check check (
    receipt_no = 'CL-' || receipt_year::text || '-' ||
      case when receipt_seq < 1000000
           then lpad(receipt_seq::text, 6, '0')
           else receipt_seq::text end
  )
);

-- Admin list is sorted newest first
create index if not exists donation_receipts_issued_at_idx
  on public.donation_receipts (issued_at desc);

-- 3. Row Level Security: admins read; nobody but service_role writes
alter table public.donation_receipts enable row level security;

-- Extra safety on top of RLS: browser roles get no write privileges at all
revoke insert, update, delete, truncate on public.donation_receipts
  from anon, authenticated;

drop policy if exists "Admin reads donation receipts" on public.donation_receipts;
create policy "Admin reads donation receipts"
  on public.donation_receipts for select
  to authenticated
  using (public.is_admin());

-- 4. Next receipt number for the current Malaysian year.
--    The INSERT ... ON CONFLICT DO UPDATE locks the year's counter row,
--    so two calls at the same moment wait for each other and never get
--    the same number. A new year starts its own row at 1.
--    Note: if the caller gets a number but then fails to insert the
--    receipt, that number is skipped (a gap), never reused.
create or replace function public.next_receipt_no()
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_year integer := extract(year from (now() at time zone 'Asia/Kuala_Lumpur'))::integer;
  v_seq integer;
begin
  insert into public.receipt_counters as c (year, last_seq)
  values (v_year, 1)
  on conflict (year) do update
    set last_seq = c.last_seq + 1
  returning c.last_seq into v_seq;

  return 'CL-' || v_year::text || '-' ||
    case when v_seq < 1000000
         then lpad(v_seq::text, 6, '0')
         else v_seq::text end;
end;
$$;

-- Supabase grants EXECUTE to anon/authenticated by default, so revoke
-- from them explicitly (not just from public).
revoke execute on function public.next_receipt_no() from public, anon, authenticated;
grant execute on function public.next_receipt_no() to service_role;

-- 5. New private bucket for receipt PDFs: max 2 MB, PDF only
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('e-receipts', 'e-receipts', false, 2097152, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Admins may read (needed to create signed URLs). No insert/update/delete
-- policies: only service_role (the Edge Function) can write here.
drop policy if exists "Admin reads e-receipts" on storage.objects;
create policy "Admin reads e-receipts"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'e-receipts' and public.is_admin());
