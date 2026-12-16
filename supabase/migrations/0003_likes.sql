-- ============================================================
-- 0003_likes.sql
-- Likes for plain (non-RSVP, non-poll) posts.
-- One row per (post, member); "unliking" deletes the row.
-- Run in the Supabase SQL editor (or `supabase db push`).
-- ============================================================

create table if not exists public.likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists likes_post_idx on public.likes (post_id);

alter table public.likes enable row level security;

-- Read: any approved member can see the like count.
drop policy if exists "likes_select_approved" on public.likes;
create policy "likes_select_approved"
  on public.likes for select
  using (public.is_approved_member());

-- Create: a member can like a post (once).
drop policy if exists "likes_insert_own" on public.likes;
create policy "likes_insert_own"
  on public.likes for insert
  with check (user_id = auth.uid() and public.is_approved_member());

-- Remove: a member (or an admin) can unlike their own like.
drop policy if exists "likes_delete_own_or_admin" on public.likes;
create policy "likes_delete_own_or_admin"
  on public.likes for delete
  using (user_id = auth.uid() or public.is_admin());
