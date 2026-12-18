-- ============================================================
-- 0011_pin_posts.sql
-- Feature: Pin a post. Admins can pin a post so it sits at the
-- top of the feed, above the newest posts. The column is added
-- with a default so every existing post is simply "not pinned".
-- No new policies needed: posts already have posts_update_admin
-- and posts_select_public — the new column is read/written under
-- those same policies.
-- ============================================================

alter table public.posts
  add column if not exists is_pinned boolean not null default false;

comment on column public.posts.is_pinned is
  'Pinned posts sort first in the feed. Admin-only to change.';

-- The feed orders by (is_pinned desc, created_at desc); a partial
-- index on the few pinned rows keeps that order cheap.
create index if not exists posts_pinned_idx
  on public.posts (created_at desc)
  where is_pinned;
