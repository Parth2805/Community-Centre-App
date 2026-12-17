-- ============================================================
-- 0009_rsvp_closes.sql
-- Add an optional close time to RSVPs (mirrors poll_closes_at).
-- When rsvp_closes_at is in the past, RsvpWidget disables input.
-- ============================================================

alter table public.posts
  add column if not exists rsvp_closes_at timestamptz;