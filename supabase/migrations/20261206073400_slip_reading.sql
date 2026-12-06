-- US03 Step 2: columns for reading payment slips (bank transfer / DuitNow).
-- The read-slip Edge Function (service_role) fills these in later;
-- admins may correct them. Donors can never set them.
-- Applies to BOTH public.pledges and public.subscriptions.
-- Safe to re-run: IF NOT EXISTS / CREATE OR REPLACE / DROP TRIGGER IF EXISTS.
-- begin/commit: everything is applied together, or none of it.

begin;

-- 1. New columns -------------------------------------------------------------
alter table public.pledges
  add column if not exists slip_amount numeric(10,2),
  add column if not exists slip_date date,
  add column if not exists slip_reference text,
  add column if not exists slip_bank text,
  add column if not exists slip_read_status text not null default 'none'
    constraint pledges_slip_read_status_check
    check (slip_read_status in ('none', 'pending', 'done', 'failed')),
  add column if not exists slip_read_error text,
  add column if not exists slip_raw jsonb,
  add column if not exists slip_read_at timestamptz,
  add column if not exists slip_corrected boolean not null default false;

alter table public.subscriptions
  add column if not exists slip_amount numeric(10,2),
  add column if not exists slip_date date,
  add column if not exists slip_reference text,
  add column if not exists slip_bank text,
  add column if not exists slip_read_status text not null default 'none'
    constraint subscriptions_slip_read_status_check
    check (slip_read_status in ('none', 'pending', 'done', 'failed')),
  add column if not exists slip_read_error text,
  add column if not exists slip_raw jsonb,
  add column if not exists slip_read_at timestamptz,
  add column if not exists slip_corrected boolean not null default false;

-- 2. Existing rows that already have a receipt are queued for reading.
--    Only 'none' rows are touched, so a re-run never undoes 'done'/'failed'.
update public.pledges
  set slip_read_status = 'pending'
  where receipt_path is not null and slip_read_status = 'none';

update public.subscriptions
  set slip_read_status = 'pending'
  where receipt_path is not null and slip_read_status = 'none';

-- 3. BEFORE INSERT: donors cannot fill in slip_* fields.
--    Unless the caller is service_role, every slip_* field goes back to its
--    default. The only thing a donor may set: slip_read_status = 'pending',
--    and only when the row has a receipt.
--    NOT security definer on purpose: current_user must be the CALLER's
--    role (anon / authenticated / service_role), not the function owner.
create or replace function public.reset_slip_fields_on_insert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user = 'service_role' then
    return new;
  end if;

  new.slip_amount    := null;
  new.slip_date      := null;
  new.slip_reference := null;
  new.slip_bank      := null;
  new.slip_read_error := null;
  new.slip_raw       := null;
  new.slip_read_at   := null;
  new.slip_corrected := false;

  if new.receipt_path is not null and new.slip_read_status = 'pending' then
    new.slip_read_status := 'pending';
  else
    new.slip_read_status := 'none';
  end if;

  return new;
end;
$$;

drop trigger if exists pledge_slip_insert_guard on public.pledges;
create trigger pledge_slip_insert_guard
before insert on public.pledges
for each row execute function public.reset_slip_fields_on_insert();

drop trigger if exists subscription_slip_insert_guard on public.subscriptions;
create trigger subscription_slip_insert_guard
before insert on public.subscriptions
for each row execute function public.reset_slip_fields_on_insert();

-- 4. BEFORE UPDATE: only admins (is_admin()) or service_role may change
--    slip_* fields. The existing "Admin updates ..." RLS policies already
--    block everyone else from updating at all; this is a second lock in case
--    a looser update policy is ever added. No existing policy is changed.
--    postgres / supabase_admin (SQL Editor, migrations) are also allowed.
create or replace function public.guard_slip_fields_on_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.slip_amount, new.slip_date, new.slip_reference, new.slip_bank,
      new.slip_read_status, new.slip_read_error, new.slip_raw,
      new.slip_read_at, new.slip_corrected)
     is not distinct from
     (old.slip_amount, old.slip_date, old.slip_reference, old.slip_bank,
      old.slip_read_status, old.slip_read_error, old.slip_raw,
      old.slip_read_at, old.slip_corrected) then
    return new;  -- no slip_* change: nothing to check
  end if;

  if current_user in ('service_role', 'postgres', 'supabase_admin')
     or public.is_admin() then
    return new;
  end if;

  raise exception 'slip_fields_admin_only' using errcode = '42501';
end;
$$;

drop trigger if exists pledge_slip_update_guard on public.pledges;
create trigger pledge_slip_update_guard
before update on public.pledges
for each row execute function public.guard_slip_fields_on_update();

drop trigger if exists subscription_slip_update_guard on public.subscriptions;
create trigger subscription_slip_update_guard
before update on public.subscriptions
for each row execute function public.guard_slip_fields_on_update();

-- Trigger functions are never called directly
revoke execute on function public.reset_slip_fields_on_insert() from public, anon, authenticated;
revoke execute on function public.guard_slip_fields_on_update() from public, anon, authenticated;

commit;
