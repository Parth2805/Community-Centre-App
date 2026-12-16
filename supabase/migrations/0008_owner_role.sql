-- ============================================================
-- 0008_owner_role.sql
-- Introduce an immutable 'owner' role above admin.
-- Run in the Supabase SQL editor (or `supabase db push`).
--
-- Order matters:
--   1. relax the role check constraint
--   2. make is_admin() treat owner as admin
--   3. ONE-TIME GRANT of the owner role (must happen BEFORE the
--      protection triggers exist — with no JWT the triggers would
--      treat this session as "someone else" and raise)
--   4. protection triggers (block role/status changes on the owner
--      row and block anyone from minting a second owner)
-- ============================================================

-- 1. Allow the new role value.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('owner', 'admin', 'member'));

-- 2. Owner counts as admin everywhere (admin UI, posts, settings,
--    member list). All existing policies use is_admin() and keep
--    working unchanged.
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'owner') and status = 'approved'
  );
$$;

-- 3. ONE-TIME GRANT: promote the site owner.
update public.profiles
set role = 'owner', status = 'approved', updated_at = now()
where lower(email) = 'pparth28@gmail.com';

-- 4a. No one except the owner may change the owner's role/status.
--     (auth.uid() is NULL for service-role / dashboard sessions, so
--      those are blocked too — `NULL is distinct from <id>` is true.)
create or replace function public.protect_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role = 'owner'
     and auth.uid() is distinct from old.id
     and (new.role is distinct from old.role or new.status is distinct from old.status)
  then
    raise exception 'The owner role is protected and can only be changed by the owner';
  end if;

  if new.role = 'owner'
     and old.role is distinct from 'owner'
     and auth.uid() is distinct from old.id
  then
    raise exception 'Only the owner can grant the owner role';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_owner_update on public.profiles;
create trigger trg_protect_owner_update
  before update on public.profiles
  for each row execute function public.protect_owner();

-- 4b. Deleting the owner's profile row is not a demotion workaround.
create or replace function public.protect_owner_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role = 'owner' and auth.uid() is distinct from old.id then
    raise exception 'The owner profile cannot be deleted';
  end if;
  return old;
end;
$$;

drop trigger if exists trg_protect_owner_delete on public.profiles;
create trigger trg_protect_owner_delete
  before delete on public.profiles
  for each row execute function public.protect_owner_delete();