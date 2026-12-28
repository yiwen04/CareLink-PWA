-- US10: monthly Kids Heroes payments, reminders and e-receipts (database part).
--
-- Months are calendar months in Malaysia time, stored as the 1st of the month.
-- Donors never touch the new tables directly: they use the functions below
-- with their private hero id, or their verified login email.
--
-- Run once. There is no begin/commit in this file on purpose: a "commit"
-- would end a test transaction that is meant to be rolled back.

-- 1. New columns on subscriptions -------------------------------------------
alter table public.subscriptions
  add column tracking_from date
    constraint subscriptions_tracking_from_check
    check (tracking_from is null or extract(day from tracking_from) = 1),
  add column reminders_enabled boolean not null default true;

-- Donors cannot set these when subscribing.
-- NOT security definer on purpose: current_user must be the CALLER's role.
create function public.reset_hero_fields_on_insert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') then
    new.tracking_from := null;
    new.reminders_enabled := true;
  end if;
  return new;
end;
$$;

create trigger subscription_hero_insert_guard
before insert on public.subscriptions
for each row execute function public.reset_hero_fields_on_insert();

-- 2. hero_payments: one row per monthly payment -----------------------------
create table public.hero_payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id),
  period date not null check (extract(day from period) = 1),
  amount numeric(10,2) not null check (amount > 0), -- filled in by the trigger below
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  source text not null check (source in ('signup', 'donor', 'admin')),
  receipt_path text
    check (receipt_path is null or (receipt_path like 'subscriptions/%' and char_length(receipt_path) <= 300)),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

-- One live payment per month. A rejected one does not count, so the donor can send again.
create unique index hero_payments_one_live_per_month
  on public.hero_payments (subscription_id, period)
  where status in ('pending', 'paid');

create index hero_payments_subscription_period_idx
  on public.hero_payments (subscription_id, period);

-- Before insert: the amount always comes from the subscription, never the caller
create function public.fill_hero_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select s.amount into new.amount
  from subscriptions s
  where s.id = new.subscription_id and s.status = 'active';

  if not found then
    raise exception 'hero_not_active' using errcode = 'CL005';
  end if;

  if new.period > hero_current_month() then
    raise exception 'future_month' using errcode = 'CL010';
  end if;

  if new.status = 'pending' then
    new.decided_at := null;
  else
    new.decided_at := coalesce(new.decided_at, now());
  end if;
  return new;
end;
$$;

create trigger hero_payment_fill
before insert on public.hero_payments
for each row execute function public.fill_hero_payment();

-- Before update: only pending -> paid or rejected, and nothing else may change,
-- so a payment always matches its e-receipt.
-- NOT security definer on purpose (see current_user). The SQL Editor
-- (postgres) may still correct a mistake or prepare test records.
create function public.guard_hero_payment_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  if old.status <> 'pending'
     or new.status not in ('paid', 'rejected')
     or (new.id, new.subscription_id, new.period, new.amount, new.source, new.receipt_path, new.created_at)
        is distinct from
        (old.id, old.subscription_id, old.period, old.amount, old.source, old.receipt_path, old.created_at) then
    raise exception 'hero_payment_locked' using errcode = 'CL009';
  end if;

  new.decided_at := now();
  return new;
end;
$$;

create trigger hero_payment_update_guard
before update on public.hero_payments
for each row execute function public.guard_hero_payment_update();

alter table public.hero_payments enable row level security;

-- Browser roles get only what the admin page needs; the policies then limit it to admins
revoke all on public.hero_payments from anon, authenticated;
grant select on public.hero_payments to authenticated;
grant insert (subscription_id, period, status, source) on public.hero_payments to authenticated;
grant update (status) on public.hero_payments to authenticated;
grant select on public.hero_payments to service_role;

create policy "Admin reads hero payments"
  on public.hero_payments for select to authenticated
  using (public.is_admin());
-- "Mark as paid" is the only thing an admin adds by hand
create policy "Admin marks hero months as paid"
  on public.hero_payments for insert to authenticated
  with check (public.is_admin() and source = 'admin' and status = 'paid');
create policy "Admin updates hero payments"
  on public.hero_payments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 3. hero_reminders: at most one reminder per hero per month ----------------
create table public.hero_reminders (
  subscription_id uuid not null references public.subscriptions(id),
  period date not null check (extract(day from period) = 1),
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  error text check (error is null or char_length(error) <= 100), -- short code only
  sent_at timestamptz,
  primary key (subscription_id, period)
);

alter table public.hero_reminders enable row level security;

revoke all on public.hero_reminders from anon, authenticated;
grant select on public.hero_reminders to authenticated;
grant select, insert, update on public.hero_reminders to service_role;

create policy "Admin reads hero reminders"
  on public.hero_reminders for select to authenticated
  using (public.is_admin());

-- 4. donation_receipts: also for monthly payments ---------------------------
alter table public.donation_receipts
  add column hero_payment_id uuid references public.hero_payments(id),
  add constraint donation_receipts_hero_payment_key unique (hero_payment_id),
  drop constraint donation_receipts_source_type_check,
  add constraint donation_receipts_source_type_check
    check (source_type in ('pledge', 'subscription', 'hero_payment')),
  drop constraint donation_receipts_source_check,
  -- Exactly one source, and it matches source_type
  add constraint donation_receipts_source_check check (
    (source_type = 'pledge'
      and pledge_id is not null and subscription_id is null and hero_payment_id is null)
    or
    (source_type = 'subscription'
      and subscription_id is not null and pledge_id is null and hero_payment_id is null)
    or
    (source_type = 'hero_payment'
      and hero_payment_id is not null and pledge_id is null and subscription_id is null)
  );

-- 5. Shared month rules (private helpers) -----------------------------------

-- The 1st of the current month in Malaysia
create function public.hero_current_month()
returns date
language sql
stable
set search_path = public
as $$
  select date_trunc('month', now() at time zone 'Asia/Kuala_Lumpur')::date;
$$;

-- One hero's status for one month:
--   paid / pending  there is a live payment (also in an untracked month, e.g. sign-up)
--   not_tracked     before tracking_from, with no live payment
--   rejected        the last receipt was not matched
--   missed          a past month with nothing
--   not_paid        this month, nothing yet
--   null            the subscription is not active (or does not exist)
create function public.hero_month_status(p_sub_id uuid, p_period date)
returns text
language sql
stable
set search_path = public
as $$
  select coalesce(
    (select p.status from hero_payments p
      where p.subscription_id = s.id and p.period = p_period
        and p.status in ('pending', 'paid')),
    case
      when s.tracking_from is null or p_period < s.tracking_from then 'not_tracked'
      when exists (select 1 from hero_payments p
                    where p.subscription_id = s.id and p.period = p_period
                      and p.status = 'rejected') then 'rejected'
      when p_period < hero_current_month() then 'missed'
      else 'not_paid'
    end)
  from subscriptions s
  where s.id = p_sub_id and s.status = 'active';
$$;

-- Inactive: missed BOTH of the last 2 finished months and has not paid this
-- month. A rejected receipt counts as missed. Pending and untracked months do not.
create function public.hero_is_inactive(p_sub_id uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(
    hero_month_status(p_sub_id, hero_current_month()) <> 'paid'
    and hero_month_status(p_sub_id, (hero_current_month() - interval '1 month')::date) in ('missed', 'rejected')
    and hero_month_status(p_sub_id, (hero_current_month() - interval '2 months')::date) in ('missed', 'rejected'),
    false);
$$;

-- 6. Activation: the sign-up transfer pays for the first month --------------
create function public.record_hero_signup_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'active' and old.status is distinct from 'active' then
    insert into hero_payments (subscription_id, period, status, source)
    values (new.id, hero_current_month(), 'paid', 'signup')
    on conflict (subscription_id, period) where status in ('pending', 'paid') do nothing;

    -- Nothing inserted = that month already has a payment: leave everything as it is
    if found then
      update subscriptions
      set tracking_from = (hero_current_month() + interval '1 month')::date
      where id = new.id;
    end if;
  end if;
  return new;
end;
$$;

-- "after update": started_at is already set by subscription_started_at
create trigger subscription_signup_payment
after update of status on public.subscriptions
for each row execute function public.record_hero_signup_payment();

-- 7. Existing active heroes -------------------------------------------------
--    Tracked from January 2027. If this file is applied later, a hero who
--    joined in 2027 is tracked from the month after joining, as in part 6.
insert into public.hero_payments (subscription_id, period, status, source, created_at, decided_at)
select
  s.id,
  date_trunc('month', coalesce(s.started_at, s.created_at) at time zone 'Asia/Kuala_Lumpur')::date,
  'paid',
  'signup',
  coalesce(s.started_at, s.created_at),
  coalesce(s.started_at, s.created_at)
from public.subscriptions s
where s.status = 'active';

update public.subscriptions s
set tracking_from = greatest(
  date '2027-01-01',
  (date_trunc('month', coalesce(s.started_at, s.created_at) at time zone 'Asia/Kuala_Lumpur')
    + interval '1 month')::date
)
where s.status = 'active';

-- 8. Donor functions (the private hero id works like a password) ------------

-- Send this month's receipt. Error codes the page can explain:
--   CL005 not an active hero, CL006 untracked month,
--   CL007 this month already has a payment, CL008 wrong file path
create function public.submit_hero_payment(p_sub_id uuid, p_receipt_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text := hero_month_status(p_sub_id, hero_current_month());
begin
  if v_status is null then
    raise exception 'hero_not_active' using errcode = 'CL005';
  end if;
  if v_status = 'not_tracked' then
    raise exception 'month_not_tracked' using errcode = 'CL006';
  end if;
  if v_status in ('pending', 'paid') then
    raise exception 'month_already_sent' using errcode = 'CL007';
  end if;
  if p_receipt_path is null or p_receipt_path !~
     '^subscriptions/monthly/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$' then
    raise exception 'bad_receipt_path' using errcode = 'CL008';
  end if;

  insert into hero_payments (subscription_id, period, status, source, receipt_path)
  values (p_sub_id, hero_current_month(), 'pending', 'donor', p_receipt_path);
exception
  -- Two tabs at the same moment: the unique index lets only one through
  when unique_violation then
    raise exception 'month_already_sent' using errcode = 'CL007';
end;
$$;

-- Turn the monthly reminder emails on or off. Returns false for an unknown id.
create function public.set_hero_reminders(p_sub_id uuid, p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update subscriptions set reminders_enabled = p_enabled where id = p_sub_id;
  return found;
end;
$$;

-- New columns mean drop + create, so the revoke and grant lines are repeated below.
-- Safe fields only: never the email or phone.
drop function public.get_hero_status(uuid);
create function public.get_hero_status(sub_id uuid)
returns table (
  first_name text,
  tier_name text,
  amount numeric,
  status text,
  started_at timestamptz,
  month_status text,        -- this month, see hero_month_status()
  is_inactive boolean,
  reminders_enabled boolean,
  tracking_from date        -- the first tracked month
)
language sql
stable
security definer
set search_path = public
as $$
  select
    split_part(trim(s.donor_name), ' ', 1),
    t.name,
    s.amount,
    s.status,
    s.started_at,
    hero_month_status(s.id, hero_current_month()),
    hero_is_inactive(s.id),
    s.reminders_enabled,
    s.tracking_from
  from subscriptions s
  left join subscription_tiers t on t.id = s.tier_id
  where s.id = sub_id;
$$;

drop function public.get_my_donations();
create function public.get_my_donations()
returns table (
  kind text,              -- 'pledge', 'subscription' or 'hero_payment'
  id uuid,
  title text,             -- item name, tier name or "Kids Heroes – January 2027"
  qty integer,            -- pledges only
  amount numeric,
  status text,            -- pledge: pending/confirmed/rejected/redirected
                          -- subscription: pending/active/failed
                          -- hero_payment: pending/paid/rejected
  created_at timestamptz,
  started_at timestamptz, -- subscriptions only (for hero season badges)
  receipt_no text,
  receipt_pdf_path text,
  month_status text,      -- subscriptions only: this month
  is_inactive boolean     -- subscriptions only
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
    r.pdf_path                             as d_receipt_pdf_path,
    null::text                             as d_month_status,
    null::boolean                          as d_is_inactive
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
    hero_is_inactive(s.id)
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
    null::boolean
  from me
  join public.subscriptions s
    on me.email is not null and lower(s.donor_email) = me.email
  join public.hero_payments hp on hp.subscription_id = s.id and hp.source <> 'signup'
  left join public.donation_receipts r on r.hero_payment_id = hp.id

  order by 7 desc;  -- created_at, newest first
$$;

-- 9. Admin: every active hero's status for one month ------------------------
--    A rejected receipt counts as not_paid (this month) or missed (past month).
--    Heroes who were not tracked in that month are left out.
create function public.get_hero_month(p_period date)
returns table (
  subscription_id uuid,
  donor_name text,
  donor_email text,
  amount numeric,
  month_status text,      -- paid / pending / not_paid / missed
  payment_id uuid,        -- the live payment, if any
  payment_source text,
  receipt_path text,      -- the donor's transfer receipt
  submitted_at timestamptz,
  decided_at timestamptz,
  receipt_no text,        -- the e-receipt
  email_status text,
  reminder_status text,
  reminder_sent_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_period date := date_trunc('month', p_period::timestamp)::date;
begin
  if not is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;

  return query
  select
    s.id,
    s.donor_name,
    s.donor_email,
    coalesce(hp.amount, s.amount),
    case
      when m.st <> 'rejected' then m.st
      when v_period < hero_current_month() then 'missed'
      else 'not_paid'
    end,
    hp.id,
    hp.source,
    hp.receipt_path,
    hp.created_at,
    hp.decided_at,
    r.receipt_no,
    r.email_status,
    rem.status,
    rem.sent_at
  from subscriptions s
  cross join lateral (select hero_month_status(s.id, v_period) as st) m
  left join hero_payments hp
    on hp.subscription_id = s.id and hp.period = v_period and hp.status in ('pending', 'paid')
  -- The sign-up month keeps the e-receipt made at activation (US04)
  left join donation_receipts r
    on r.hero_payment_id = hp.id or (hp.source = 'signup' and r.subscription_id = s.id)
  left join hero_reminders rem
    on rem.subscription_id = s.id and rem.period = v_period
  where s.status = 'active' and m.st <> 'not_tracked'
  order by s.donor_name, s.id;
end;
$$;

-- 10. Who may call what -----------------------------------------------------
-- Supabase grants EXECUTE to anon/authenticated by default, so revoke from
-- them explicitly (not just from public).
revoke execute on function public.reset_hero_fields_on_insert() from public, anon, authenticated;
revoke execute on function public.fill_hero_payment() from public, anon, authenticated;
revoke execute on function public.guard_hero_payment_update() from public, anon, authenticated;
revoke execute on function public.record_hero_signup_payment() from public, anon, authenticated;

-- Helpers: only the functions above and the reminder Edge Function use them
revoke execute on function public.hero_current_month() from public, anon, authenticated;
revoke execute on function public.hero_month_status(uuid, date) from public, anon, authenticated;
revoke execute on function public.hero_is_inactive(uuid) from public, anon, authenticated;
grant execute on function public.hero_current_month() to service_role;
grant execute on function public.hero_month_status(uuid, date) to service_role;
grant execute on function public.hero_is_inactive(uuid) to service_role;

revoke execute on function public.submit_hero_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.submit_hero_payment(uuid, text) to anon, authenticated;

revoke execute on function public.set_hero_reminders(uuid, boolean) from public, anon, authenticated;
grant execute on function public.set_hero_reminders(uuid, boolean) to anon, authenticated;

revoke execute on function public.get_hero_status(uuid) from public, anon, authenticated;
grant execute on function public.get_hero_status(uuid) to anon, authenticated;

revoke execute on function public.get_my_donations() from public, anon, authenticated;
grant execute on function public.get_my_donations() to authenticated;

revoke execute on function public.get_hero_month(date) from public, anon, authenticated;
grant execute on function public.get_hero_month(date) to authenticated;
