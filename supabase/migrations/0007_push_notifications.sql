-- ============================================================
-- 0007_push_notifications.sql
-- Web Push subscriptions + a trigger that calls the
-- `notify-new-post` Edge Function whenever a new post is created.
--
-- After running this file you must ALSO store the function's auth
-- token (once only):
--   insert into public.settings (key, value)
--   values ('notify_auth_token', '<your service_role key>')
--   on conflict (key) do update set value = excluded.value;
-- (Dashboard → Project Settings → API → service_role key.
--  The token lives in the admin-only `settings` table, NOT in the
--  trigger source.)
-- ============================================================

create table if not exists public.push_subscriptions (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  endpoint   text not null,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now(),
  primary key (endpoint)
);

alter table public.push_subscriptions enable row level security;

-- Members manage only their own subscriptions; the Edge Function reads
-- all rows with the service role key (bypasses RLS).
create policy "push_select_own"
  on public.push_subscriptions for select
  using (auth.uid() = user_id);

create policy "push_insert_own"
  on public.push_subscriptions for insert
  with check (auth.uid() = user_id);

create policy "push_delete_own"
  on public.push_subscriptions for delete
  using (auth.uid() = user_id);

-- pg_net lets Postgres itself make the outbound HTTPS call.
create extension if not exists pg_net;

-- Where the trigger should call. Project ref is already filled in from
-- this deployment — change only if you move projects.
insert into public.settings (key, value)
values ('notify_function_url', 'https://uyhavkdyvmtkwrpdnfex.functions.supabase.co/notify-new-post')
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- Trigger function: fire-and-forget call to the Edge Function.
-- If the URL/token aren't configured yet (or the call fails) the
-- post insert still succeeds — notifications must never block posting.
-- ------------------------------------------------------------
create or replace function public.notify_new_post()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url   text;
  v_token text;
begin
  begin
    select value into v_url   from public.settings where key = 'notify_function_url';
    select value into v_token from public.settings where key = 'notify_auth_token';
  exception when others then
    return new;
  end;

  if v_url is null or v_token is null then
    return new;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || v_token,
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'headline',   new.headline,
      'created_by', coalesce(new.created_by, '00000000-0000-0000-0000-000000000000')::text,
      'url',        '/post/' || new.id::text
    ),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_new_post on public.posts;
create trigger trg_notify_new_post
  after insert on public.posts
  for each row execute function public.notify_new_post();