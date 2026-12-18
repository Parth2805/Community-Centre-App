-- ============================================================
-- 0012_realtime_counts.sql
-- Feature: Live RSVP + poll counts. Adds the two tables to the
-- default realtime publication so clients can subscribe to
-- postgres_changes events. RLS still applies to realtime
-- broadcasts (rsvp_select_approved / votes_select_approved),
-- so only approved members receive the events — no policy
-- changes needed.
-- Note: must run before the client subscribes, or the channel
-- silently receives nothing (publication is checked at
-- connect time).
-- ============================================================

-- If either table is already in the publication this ALTER
-- raises a 23503 duplicate error; wrap both in DO blocks so a
-- re-run is a no-op instead of a failure.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'rsvps'
  ) then
    alter publication supabase_realtime add table public.rsvps;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'poll_votes'
  ) then
    alter publication supabase_realtime add table public.poll_votes;
  end if;
end $$;
