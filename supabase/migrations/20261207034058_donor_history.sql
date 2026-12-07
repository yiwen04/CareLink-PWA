-- US07: donor history login (email code)
--
-- A logged-in donor can read ONLY their own pledges, Kids Heroes
-- subscriptions and e-receipt PDFs, matched on their VERIFIED login email.
--
-- No new table policies: pledges, subscriptions and donation_receipts stay
-- admin-only. Donors go through get_my_donations(), which returns safe
-- fields only (no phone, no slip/AI fields, no transfer-slip paths),
-- the same pattern as get_pledge_status() and get_hero_status().

-- 1. Fast, case-insensitive lookups by email
create index if not exists pledges_donor_email_lower_idx
  on public.pledges (lower(donor_email));
create index if not exists subscriptions_donor_email_lower_idx
  on public.subscriptions (lower(donor_email));
create index if not exists donation_receipts_donor_email_lower_idx
  on public.donation_receipts (lower(donor_email));

-- 2. The logged-in user's email, but ONLY if it has been verified
--    (email_confirmed_at set by the email code). Null for visitors and
--    for unverified accounts, so nobody can sign up with someone else's
--    email and read their history.
create or replace function public.my_verified_email()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select lower(trim(u.email))
  from auth.users u
  where u.id = auth.uid()
    and u.email_confirmed_at is not null
    and u.email is not null;
$$;

revoke execute on function public.my_verified_email() from public, anon;
grant execute on function public.my_verified_email() to authenticated;

-- 3. The donor's history: pledges + subscriptions, newest first.
--    receipt_no / receipt_pdf_path are filled only once an e-receipt
--    exists (confirmed pledge or active subscription, US04).
create or replace function public.get_my_donations()
returns table (
  kind text,              -- 'pledge' or 'subscription'
  id uuid,
  title text,             -- wish list item name or Kids Heroes tier name
  qty integer,            -- pledges only
  amount numeric,
  status text,            -- pledge: pending/confirmed/rejected/redirected
                          -- subscription: pending/active/failed
  created_at timestamptz,
  started_at timestamptz, -- subscriptions only (for hero season badges)
  receipt_no text,
  receipt_pdf_path text
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select public.my_verified_email() as email
  )
  select
    'pledge'::text                         as d_kind,
    p.id                                   as d_id,
    w.name                                 as d_title,
    p.qty                                  as d_qty,
    coalesce(r.amount, p.qty * w.unit_price) as d_amount,
    p.status                               as d_status,
    p.created_at                           as d_created_at,
    null::timestamptz                      as d_started_at,
    r.receipt_no                           as d_receipt_no,
    r.pdf_path                             as d_receipt_pdf_path
  from me
  join public.pledges p
    on me.email is not null and lower(p.donor_email) = me.email
  join public.wishlist_items w on w.id = p.wishlist_item_id
  left join public.donation_receipts r on r.pledge_id = p.id

  union all

  select
    'subscription'::text,
    s.id,
    coalesce(t.name, 'Kids Heroes'),
    null::integer,
    s.amount,
    s.status,
    s.created_at,
    s.started_at,
    r.receipt_no,
    r.pdf_path
  from me
  join public.subscriptions s
    on me.email is not null and lower(s.donor_email) = me.email
  left join public.subscription_tiers t on t.id = s.tier_id
  left join public.donation_receipts r on r.subscription_id = s.id

  order by 7 desc;  -- created_at, newest first
$$;

revoke execute on function public.get_my_donations() from public, anon;
grant execute on function public.get_my_donations() to authenticated;

-- 4. Donors may download ONLY their own e-receipt PDFs.
--    Helper is security definer because donation_receipts is admin-only
--    under RLS, so a plain subquery inside the storage policy would see nothing.
create or replace function public.owns_e_receipt(p_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.donation_receipts r
    where r.pdf_path = p_path
      and lower(r.donor_email) = public.my_verified_email()
  );
$$;

revoke execute on function public.owns_e_receipt(text) from public, anon;
grant execute on function public.owns_e_receipt(text) to authenticated;

drop policy if exists "Donors read own e-receipts" on storage.objects;
create policy "Donors read own e-receipts"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'e-receipts' and public.owns_e_receipt(name));
