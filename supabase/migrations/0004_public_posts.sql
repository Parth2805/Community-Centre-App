-- ============================================================
-- 0004_public_posts.sql
-- Make posts publicly readable so shared /post/:id links open for anyone
-- (members, pending members, and not-signed-in visitors). Interactions
-- (like / RSVP / vote) still require an approved member — unchanged.
-- ============================================================

drop policy if exists "posts_select_approved" on public.posts;
create policy "posts_select_public"
  on public.posts for select
  using (true);