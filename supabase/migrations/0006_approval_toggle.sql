-- ============================================================
-- 0006_approval_toggle.sql
-- Global "require approval" switch + a small key/value settings
-- table for admin configuration.
--
--   require_approval = 'true'  -> new signups start as 'pending'
--   require_approval = 'false' -> new signups are approved instantly
--
-- Default is 'true' (the site's current behaviour). The trigger
-- falls back to 'pending' if the setting can't be read, so the
-- app never auto-approves by accident. Only NEW signups are
-- affected — members already pending stay pending.
-- ============================================================

create table if not exists public.settings (
  key        text primary key,
  value      text not null,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Seed the default: approval required.
insert into public.settings (key, value)
values ('require_approval', 'true')
on conflict (key) do nothing;

alter table public.settings enable row level security;

create policy "settings_select_admin"
  on public.settings for select
  using (public.is_admin());

create policy "settings_insert_admin"
  on public.settings for insert
  with check (public.is_admin());

create policy "settings_update_admin"
  on public.settings for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "settings_delete_admin"
  on public.settings for delete
  using (public.is_admin());

-- ------------------------------------------------------------
-- Rebuild the signup trigger so the initial status depends on
-- the setting. The trigger already exists (0001) and still
-- points at this function, so replacing the function is enough.
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  require_approval boolean := true;
begin
  begin
    select (value = 'true') into require_approval
    from public.settings
    where key = 'require_approval';
  exception when others then
    -- Fail-safe: any read problem keeps the old, safe behaviour.
    require_approval := true;
  end;

  insert into public.profiles (id, full_name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'member'), '@', 1)),
    new.email,
    'member',
    case when require_approval then 'pending' else 'approved' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
