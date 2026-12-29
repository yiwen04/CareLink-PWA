-- US13: a donor offers to send a wish list item instead of money.
--
-- An offer is a pledge with pledge_type 'item'. So the over-pledge guard, the
-- progress bar and the donor's history work for it without new tables or
-- policies. "Received" is stored as 'confirmed'; only the screens say Received.
--
-- Error codes the page can explain:
--   CL013 this item does not accept goods, CL014 expected date in the past or
--   over 60 days ahead, CL015 pledge_type cannot be changed.
--   CL004 (cannot redirect) now also covers item pledges.
--
-- Run once. There is no begin/commit in this file on purpose: a "commit"
-- would end a test transaction that is meant to be rolled back.

-- 1. Columns ----------------------------------------------------------------
-- Off by default, so bills are never offered as goods.
alter table public.wishlist_items
  add column accepts_physical boolean not null default false;

alter table public.pledges
  add column pledge_type text not null default 'money'
    check (pledge_type in ('money', 'item')),
  add column delivery_method text
    check (delivery_method in ('drop_off', 'courier')),
  add column expected_date date,
  add constraint pledges_delivery_check check (
    (pledge_type = 'item'
      and delivery_method is not null and expected_date is not null and receipt_path is null)
    or
    (pledge_type = 'money'
      and delivery_method is null and expected_date is null)
  );

-- 2. New pledges ------------------------------------------------------------
-- Same row lock and over-pledge check as before (20261118145410_pledge_guards.sql),
-- plus the two rules for item pledges.
create or replace function public.guard_pledge_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target integer;
  v_accepts_physical boolean;
  v_taken integer;
  v_remaining integer;
  v_today date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
begin
  select target_qty, accepts_physical into v_target, v_accepts_physical
  from wishlist_items
  where id = new.wishlist_item_id and status = 'active'
  for update;

  if not found then
    raise exception 'item_unavailable' using errcode = 'CL003';
  end if;

  if new.pledge_type = 'item' then
    if not v_accepts_physical then
      raise exception 'goods_not_accepted' using errcode = 'CL013';
    end if;
    -- A missing date is refused by pledges_delivery_check
    if new.expected_date < v_today or new.expected_date > v_today + 60 then
      raise exception 'bad_expected_date' using errcode = 'CL014';
    end if;
  end if;

  select coalesce(sum(qty), 0) into v_taken
  from pledges
  where wishlist_item_id = new.wishlist_item_id
    and status in ('confirmed', 'pending');

  v_remaining := greatest(0, v_target - v_taken);

  if new.qty > v_remaining then
    raise exception 'over_pledged' using errcode = 'CL001', hint = v_remaining::text;
  end if;

  return new;
end;
$$;

-- 3. Status changes ---------------------------------------------------------
-- As before, but goods can never move to the General Fund.
create or replace function public.guard_pledge_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target integer;
  v_confirmed integer;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if new.status = 'confirmed' then
    select target_qty into v_target
    from wishlist_items
    where id = new.wishlist_item_id
    for update;

    select coalesce(sum(qty), 0) into v_confirmed
    from pledges
    where wishlist_item_id = new.wishlist_item_id
      and status = 'confirmed'
      and id <> new.id;

    if v_confirmed + new.qty > v_target then
      raise exception 'over_confirm' using errcode = 'CL002',
        hint = greatest(0, v_target - v_confirmed)::text;
    end if;
  end if;

  if new.status = 'redirected'
     and (old.status <> 'pending' or not new.allow_general_fund or new.pledge_type = 'item') then
    raise exception 'cannot_redirect' using errcode = 'CL004';
  end if;

  return new;
end;
$$;

-- 4. The type is fixed ------------------------------------------------------
-- Otherwise goods could be turned into money (and get an e-receipt), or back.
create function public.lock_pledge_type()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'pledge_type_locked' using errcode = 'CL015';
end;
$$;

create trigger pledge_type_lock
before update on public.pledges
for each row
when (new.pledge_type is distinct from old.pledge_type)
execute function public.lock_pledge_type();

-- Trigger functions are never called directly
revoke execute on function public.lock_pledge_type() from public, anon, authenticated;

-- 5. Monthly report ---------------------------------------------------------
-- Same as 20261229090000_expenses.sql, except that received goods are left out of
-- missing_receipt_count. "create or replace" keeps the existing revoke and grant.
create or replace function public.get_monthly_report(p_month date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_month date := date_trunc('month', p_month::timestamp)::date;
  v_next date := (date_trunc('month', p_month::timestamp) + interval '1 month')::date;
  v_from timestamptz := v_month::timestamp at time zone 'Asia/Kuala_Lumpur';
  v_to timestamptz := v_next::timestamp at time zone 'Asia/Kuala_Lumpur';
  v_donations jsonb;
  v_donations_total numeric;
  v_expenses jsonb;
  v_expenses_total numeric;
begin
  if not is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  if v_month is null then
    raise exception 'month_missing' using errcode = '22004';
  end if;
  if v_month > hero_current_month() then
    raise exception 'future_month' using errcode = 'CL010';
  end if;

  select
    jsonb_build_object(
      'pledges', coalesce(sum(r.amount) filter (
        where r.source_type = 'pledge' and p.status is distinct from 'redirected'), 0),
      'general_fund', coalesce(sum(r.amount) filter (
        where r.source_type = 'pledge' and p.status = 'redirected'), 0),
      'hero_signups', coalesce(sum(r.amount) filter (where r.source_type = 'subscription'), 0),
      'hero_monthly', coalesce(sum(r.amount) filter (where r.source_type = 'hero_payment'), 0)
    ),
    coalesce(sum(r.amount), 0)
  into v_donations, v_donations_total
  from donation_receipts r
  left join pledges p on p.id = r.pledge_id
  where r.issued_at >= v_from and r.issued_at < v_to;

  -- Every category, also those with nothing, always in the same order
  select
    jsonb_agg(jsonb_build_object('category', c.name, 'total', coalesce(e.total, 0)) order by c.pos),
    coalesce(sum(e.total), 0)
  into v_expenses, v_expenses_total
  from unnest(array[
    'Groceries', 'Utilities', 'Therapy & Medical', 'Maintenance',
    'Rent & Salaries', 'Education', 'Others']) with ordinality as c(name, pos)
  left join (
    select category, sum(total) as total
    from expenses
    where status = 'confirmed' and expense_date >= v_month and expense_date < v_next
    group by category
  ) e on e.category = c.name;

  return jsonb_build_object(
    'month', v_month,
    'is_current', v_month = hero_current_month(),
    'donations', v_donations,
    'donations_total', v_donations_total,
    'expenses', v_expenses,
    'expenses_total', v_expenses_total,
    'difference', v_donations_total - v_expenses_total,
    -- Drafts dated in this month, plus drafts that have no date yet
    'draft_count', (
      select count(*) from expenses
      where status = 'draft'
        and (expense_date is null or (expense_date >= v_month and expense_date < v_next))),
    -- All months: the date a pledge was confirmed is not stored.
    -- Sign-up payments are left out: their e-receipt belongs to the subscription.
    'missing_receipt_count',
      (select count(*) from pledges p
        where p.status in ('confirmed', 'redirected')
          and p.pledge_type = 'money' -- goods never get an e-receipt (US13)
          and not exists (select 1 from donation_receipts r where r.pledge_id = p.id))
      + (select count(*) from subscriptions s
        where s.status = 'active'
          and not exists (select 1 from donation_receipts r where r.subscription_id = s.id))
      + (select count(*) from hero_payments hp
        where hp.status = 'paid' and hp.source <> 'signup'
          and not exists (select 1 from donation_receipts r where r.hero_payment_id = hp.id))
  );
end;
$$;

-- 6. The donor's history ----------------------------------------------------
-- Same as 20261228140000_hero_payments.sql, plus pledge_type, delivery_method and
-- expected_date. New columns need a drop, so the revoke and grant are repeated.
drop function public.get_my_donations();
create function public.get_my_donations()
returns table (
  kind text,              -- 'pledge', 'subscription' or 'hero_payment'
  id uuid,
  title text,             -- item name, tier name or "Kids Heroes – January 2027"
  qty integer,            -- pledges only
  amount numeric,         -- null for item pledges: no money was given
  status text,            -- pledge: pending/confirmed/rejected/redirected
                          -- subscription: pending/active/failed
                          -- hero_payment: pending/paid/rejected
  created_at timestamptz,
  started_at timestamptz, -- subscriptions only (for hero season badges)
  receipt_no text,
  receipt_pdf_path text,
  month_status text,      -- subscriptions only: this month
  is_inactive boolean,    -- subscriptions only
  pledge_type text,       -- pledges only: 'money' or 'item'
  delivery_method text,   -- item pledges only: 'drop_off' or 'courier'
  expected_date date      -- item pledges only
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
    case when p.pledge_type = 'money'
      then coalesce(r.amount, p.qty * w.unit_price) end as d_amount,
    p.status                               as d_status,
    p.created_at                           as d_created_at,
    null::timestamptz                      as d_started_at,
    r.receipt_no                           as d_receipt_no,
    r.pdf_path                             as d_receipt_pdf_path,
    null::text                             as d_month_status,
    null::boolean                          as d_is_inactive,
    p.pledge_type                          as d_pledge_type,
    p.delivery_method                      as d_delivery_method,
    p.expected_date                        as d_expected_date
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
    r.pdf_path,
    hero_month_status(s.id, hero_current_month()),
    hero_is_inactive(s.id),
    null::text,
    null::text,
    null::date
  from me
  join public.subscriptions s
    on me.email is not null and lower(s.donor_email) = me.email
  left join public.subscription_tiers t on t.id = s.tier_id
  left join public.donation_receipts r on r.subscription_id = s.id

  union all

  -- Monthly payments. The sign-up month is already shown by the subscription row.
  select
    'hero_payment'::text,
    hp.id,
    'Kids Heroes – ' || to_char(hp.period, 'FMMonth YYYY'),
    null::integer,
    hp.amount,
    hp.status,
    hp.created_at,
    null::timestamptz,
    r.receipt_no,
    r.pdf_path,
    null::text,
    null::boolean,
    null::text,
    null::text,
    null::date
  from me
  join public.subscriptions s
    on me.email is not null and lower(s.donor_email) = me.email
  join public.hero_payments hp on hp.subscription_id = s.id and hp.source <> 'signup'
  left join public.donation_receipts r on r.hero_payment_id = hp.id

  order by 7 desc;  -- created_at, newest first
$$;

revoke execute on function public.get_my_donations() from public, anon, authenticated;
grant execute on function public.get_my_donations() to authenticated;
