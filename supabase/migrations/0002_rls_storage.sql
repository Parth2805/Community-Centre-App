-- ============================================================
-- 0002_rls_storage.sql
-- Row Level Security policies + public image storage bucket.
-- ============================================================

-- Enable RLS
alter table public.profiles   enable row level security;
alter table public.posts      enable row level security;
alter table public.poll_votes enable row level security;
alter table public.rsvps      enable row level security;

-- ------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------
create policy "profiles_select_own_or_approved"
  on public.profiles for select
  using (id = auth.uid() or (public.is_approved_member() and status = 'approved'));

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "profiles_update_self_or_admin"
  on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy "profiles_delete_admin"
  on public.profiles for delete
  using (public.is_admin());

-- ------------------------------------------------------------
-- posts  (readable by approved members, writable by admins only)
-- ------------------------------------------------------------
create policy "posts_select_approved"
  on public.posts for select
  using (public.is_approved_member());

create policy "posts_insert_admin"
  on public.posts for insert
  with check (public.is_admin());

create policy "posts_update_admin"
  on public.posts for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "posts_delete_admin"
  on public.posts for delete
  using (public.is_admin());

-- ------------------------------------------------------------
-- poll_votes
-- ------------------------------------------------------------
create policy "votes_select_approved"
  on public.poll_votes for select
  using (public.is_approved_member());

create policy "votes_insert_own"
  on public.poll_votes for insert
  with check (user_id = auth.uid() and public.is_approved_member());

create policy "votes_update_own"
  on public.poll_votes for update
  using (user_id = auth.uid());

create policy "votes_delete_own_or_admin"
  on public.poll_votes for delete
  using (user_id = auth.uid() or public.is_admin());

-- ------------------------------------------------------------
-- rsvps
-- ------------------------------------------------------------
create policy "rsvp_select_approved"
  on public.rsvps for select
  using (public.is_approved_member());

create policy "rsvp_insert_own"
  on public.rsvps for insert
  with check (user_id = auth.uid() and public.is_approved_member());

create policy "rsvp_update_own"
  on public.rsvps for update
  using (user_id = auth.uid());

create policy "rsvp_delete_own"
  on public.rsvps for delete
  using (user_id = auth.uid());

-- ============================================================
-- Public image storage bucket (post images)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do update set public = true;

create policy "post_images_public_read"
  on storage.objects for select
  using (bucket_id = 'post-images');

create policy "post_images_admin_insert"
  on storage.objects for insert
  with check (bucket_id = 'post-images' and public.is_admin());

create policy "post_images_admin_update"
  on storage.objects for update
  using (bucket_id = 'post-images' and public.is_admin());

create policy "post_images_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'post-images' and public.is_admin());
