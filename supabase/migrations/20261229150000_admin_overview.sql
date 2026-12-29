-- US11: the Kids Heroes numbers on the admin Overview page.
--
-- One read-only function, no table changes. It returns totals only: no names,
-- emails or ids. The other numbers on the page come from get_monthly_report.
--
-- Run once. There is no begin/commit in this file on purpose: a "commit"
-- would end a test transaction that is meant to be rolled back.

-- Returns { month, hero_received, hero_promised, active_heroes }:
--   month          the 1st of the current month in Malaysia
--   hero_received  RM of this month's paid payments, including sign-ups
--   hero_promised  RM per month if every active hero gives
--   active_heroes  active subscriptions that are not inactive (hero_is_inactive)
create function public.get_admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_month date := hero_current_month();
  v_received numeric;
  v_promised numeric;
  v_active bigint;
begin
  if not is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;

  -- hero_payments.amount is never null: a trigger copies it from the subscription
  select coalesce(sum(hp.amount), 0)
  into v_received
  from hero_payments hp
  where hp.period = v_month and hp.status = 'paid';

  select coalesce(sum(s.amount), 0), count(*)
  into v_promised, v_active
  from subscriptions s
  where s.status = 'active' and not hero_is_inactive(s.id);

  return jsonb_build_object(
    'month', v_month,
    'hero_received', v_received,
    'hero_promised', v_promised,
    'active_heroes', v_active
  );
end;
$$;

-- Supabase grants EXECUTE to everyone by default, so revoke it explicitly
revoke execute on function public.get_admin_overview() from public, anon, authenticated;
grant execute on function public.get_admin_overview() to authenticated;
