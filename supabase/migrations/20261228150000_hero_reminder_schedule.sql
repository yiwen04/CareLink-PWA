-- US10: start the send-hero-reminders Edge Function every day at 01:00 UTC
-- (9:00 am Malaysia time). Sending stays off until the function's
-- REMINDERS_ENABLED secret is 'true'.
--
-- Before the first run, save the shared secret in Supabase Vault under the name
-- 'hero_cron_secret', with the same value as the function's CRON_SECRET.
-- Never write the value in this file. Without it the function answers 401.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- The same job name replaces an older version, so this is safe to run again
select cron.schedule(
  'send-hero-reminders',
  '0 1 * * *',
  $job$
  select net.http_post(
    url := 'https://zpegpwgkfnauacosjfkn.supabase.co/functions/v1/send-hero-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'hero_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  );
  $job$
);
