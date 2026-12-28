-- US05: expenses, their receipts and the monthly report (database part).
--
-- Admins only: visitors, donors and other logged-in users see nothing.
-- A confirmed expense is locked. It must go back to 'draft' before it can be
-- changed or deleted, and its receipt file cannot be deleted while it is in use.
--
-- Error codes the page can explain:
--   CL011 confirmed expense is locked, CL012 receipt date in the future,
--   CL010 report asked for a future month (same code as US10)
--
-- Run once. There is no begin/commit in this file on purpose: a "commit"
-- would end a test transaction that is meant to be rolled back.

-- 1. Table ------------------------------------------------------------------
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  -- Path inside the 'expense-receipts' bucket. Null = typed in by hand.
  -- Unique: two expenses can never share (or delete) the same file.
  receipt_path text unique
    check (receipt_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/receipt\.(jpg|png|webp|pdf)$'),
  vendor text check (char_length(vendor) between 1 and 120),
  -- Not before 2020: a misread year must not fill the month picker.
  -- "Not after today" is in the trigger below, because today changes.
  expense_date date check (expense_date >= date '2020-01-01'),
  total numeric(10,2) check (total > 0),
  category text check (category in (
    'Groceries', 'Utilities', 'Therapy & Medical', 'Maintenance',
    'Rent & Salaries', 'Education', 'Others')),
  note text check (char_length(note) <= 300),
  status text not null default 'draft' check (status in ('draft', 'confirmed')),
  read_status text not null default 'none'
    check (read_status in ('none', 'pending', 'done', 'failed')),
  read_error text check (char_length(read_error) <= 120), -- short code only
  ai_raw jsonb,
  corrected boolean not null default false, -- an admin changed what the AI read
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  confirmed_at timestamptz,

  constraint expenses_confirmed_complete check (
    status = 'draft'
    or (vendor is not null and expense_date is not null and total is not null
        and category is not null and confirmed_at is not null)
  )
);

create index expenses_date_idx on public.expenses (expense_date);
create index expenses_drafts_idx on public.expenses (created_at) where status = 'draft';

-- 2. Rules on every change --------------------------------------------------
-- NOT security definer on purpose: current_user must be the CALLER's role.
create function public.guard_expense_write()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Kuala_Lumpur')::date;
begin
  if tg_op = 'INSERT' then
    -- Never taken from the browser
    new.created_by := auth.uid();
    new.created_at := now();
    new.read_status := case when new.receipt_path is null then 'none' else 'pending' end;
    new.read_error := null;
    new.ai_raw := null;
    new.corrected := false;
  else
    -- Nothing changed, or only created_by (that admin's login was deleted)
    if to_jsonb(new) - 'created_by' = to_jsonb(old) - 'created_by' then
      return new;
    end if;

    if old.status = 'confirmed' then
      -- The only change allowed: back to draft, with everything else the same
      if new.status <> 'draft'
         or to_jsonb(new) - 'status' is distinct from to_jsonb(old) - 'status' then
        raise exception 'expense_locked' using errcode = 'CL011';
      end if;
    end if;

    -- Changed by an admin, not by the read-expense function
    if current_user <> 'service_role' then
      if old.read_status = 'pending' then
        new.read_status := 'none'; -- saved by hand before the AI answered
      elsif old.read_status = 'done'
         and (new.vendor, new.expense_date, new.total, new.category)
             is distinct from (old.vendor, old.expense_date, old.total, old.category) then
        new.corrected := true;
      end if;
    end if;
  end if;

  if new.expense_date > v_today then
    raise exception 'future_date' using errcode = 'CL012';
  end if;

  new.confirmed_at := case when new.status = 'confirmed' then now() end;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger expense_write_guard
before insert or update on public.expenses
for each row execute function public.guard_expense_write();

create function public.guard_expense_delete()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.status = 'confirmed' then
    raise exception 'expense_locked' using errcode = 'CL011';
  end if;
  return old;
end;
$$;

create trigger expense_delete_guard
before delete on public.expenses
for each row execute function public.guard_expense_delete();

-- 3. Who may do what --------------------------------------------------------
alter table public.expenses enable row level security;

-- Column by column: created_by, created_at, confirmed_at, ai_raw and read_error
-- are not in the browser's lists, so a request that sends them is refused.
revoke all on public.expenses from anon, authenticated, service_role;
grant select, delete on public.expenses to authenticated;
grant insert (receipt_path, vendor, expense_date, total, category, note, status)
  on public.expenses to authenticated;
grant update (vendor, expense_date, total, category, note, status)
  on public.expenses to authenticated;

-- read-expense: may read and save a reading, never confirm, add or delete
grant select on public.expenses to service_role;
grant update (vendor, expense_date, total, category, read_status, read_error, ai_raw, corrected)
  on public.expenses to service_role;

create policy "Admin reads expenses"
  on public.expenses for select to authenticated
  using (public.is_admin());
create policy "Admin adds expenses"
  on public.expenses for insert to authenticated
  with check (public.is_admin());
create policy "Admin updates expenses"
  on public.expenses for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admin deletes expenses"
  on public.expenses for delete to authenticated
  using (public.is_admin());

-- 4. Private bucket: max 5 MB, images or PDF only ---------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'expense-receipts',
  'expense-receipts',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
);

create policy "Admin uploads expense receipts"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'expense-receipts' and public.is_admin());
create policy "Admin reads expense receipts"
  on storage.objects for select to authenticated
  using (bucket_id = 'expense-receipts' and public.is_admin());
-- Only a file that no expense uses. So a draft is deleted first, then its file,
-- and the file of a confirmed expense is always safe.
create policy "Admin deletes unused expense receipts"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'expense-receipts'
    and public.is_admin()
    and not exists (select 1 from public.expenses e where e.receipt_path = objects.name)
  );
-- No update policy: a stored file can never be replaced or moved.

-- 5. Monthly report ---------------------------------------------------------
-- Used by both the Reports page and the PDF, so their totals always match.
-- Donations = e-receipts issued in the month. Expenses = confirmed, by receipt
-- date. Months are Malaysia time. Totals only: no names or emails.
create function public.get_monthly_report(p_month date)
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

-- Supabase grants EXECUTE to everyone by default, so revoke it explicitly
revoke execute on function public.guard_expense_write() from public, anon, authenticated;
revoke execute on function public.guard_expense_delete() from public, anon, authenticated;
revoke execute on function public.get_monthly_report(date) from public, anon, authenticated;
grant execute on function public.get_monthly_report(date) to authenticated;
