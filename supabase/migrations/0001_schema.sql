-- ============================================================
-- 0001_schema.sql
-- Tables, helper functions and safety triggers for the community app.
-- Run in the Supabase SQL editor (or `supabase db push` / `db reset`).
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Tables (created first so the helper functions below can reference them)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null,
  email      text,
  role       text not null default 'member' check (role in ('admin', 'member')),
  status     text not null default 'pending' check (status in ('pending', 'approved', 'banned')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id             uuid primary key default gen_random_uuid(),
  headline       text not null,
  description    text not null,
  image_url      text,
  event_date     timestamptz,
  location       text,
  has_poll       boolean not null default false,
  has_rsvp       boolean not null default false,
  poll_is_multi  boolean not null default false,
  poll_options   text[] not null default '{}',
  poll_closes_at timestamptz,
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.poll_votes (
  id         bigint generated always as identity primary key,
  post_id    uuid not null references public.posts (id) on delete cascade,
  option     text not null,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id, option)
);
create index if not exists poll_votes_post_idx on public.poll_votes (post_id);

create table if not exists public.rsvps (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  answer     text not null check (answer in ('yes', 'no', 'maybe')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- ------------------------------------------------------------
-- Helper functions (SECURITY DEFINER so they can read profiles without
-- recursing into RLS; the definer owns the table). Defined AFTER the tables
-- exist, because SQL functions are validated against them at creation time.
-- ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'approved'
  );
$$;

create or replace function public.is_approved_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'approved'
  );
$$;

-- ------------------------------------------------------------
-- Trigger: auto-create a pending profile row when a user signs up.
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'member'), '@', 1)),
    new.email,
    'member',
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- Trigger: stop a NON-ADMIN end-user from changing their own role / status / id
-- (prevents self-promotion to admin or self-approval). Edits made from the
-- Supabase dashboard have no user JWT, so they're always allowed — that's how
-- you bootstrap your first admin and how admins approve members.
-- ------------------------------------------------------------
create or replace function public.protect_profile_updates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (nullif(current_setting('request.jwt.claims', true), '') is not null)
     and not public.is_admin()
     and (new.role <> old.role or new.status <> old.status or new.id <> old.id)
  then
    new.id     := old.id;
    new.role   := old.role;
    new.status := old.status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_updates on public.profiles;
create trigger trg_protect_profile_updates
before update on public.profiles
for each row execute function public.protect_profile_updates();
