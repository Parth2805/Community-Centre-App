-- ============================================================
-- 0010_poll_one_vote.sql
-- Enforce one-vote-per-user for single-choice polls at the database
-- level, so the client can vote with a single atomic upsert instead of
-- delete-then-insert (which allowed a double-tap race to leave a user
-- with two votes).
--
-- 1. Partial unique index: one row per (post, user), but ONLY for
--    single-choice polls (posts.poll_is_multi = false). Multi-choice
--    polls keep allowing several options per user via the existing
--    (post_id, user_id, option) uniqueness from 0001_schema.sql.
-- 2. Guard trigger: an admin cannot flip a poll from multi -> single
--    once votes exist, because that would violate the index and break
--    the save. (Flipping single -> multi is always fine.)
--
-- If a historical double-vote race left duplicates, the index creation
-- will fail with a 23505 error — delete the older duplicate row first
-- (select the conflicting rows, keep the newest), then re-run.
-- ============================================================

create unique index if not exists poll_votes_single_choice_one
  on public.poll_votes (post_id, user_id)
  where post_id in (select id from public.posts where poll_is_multi = false);

create or replace function public.protect_single_choice_flip()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.poll_is_multi = false
     and old.poll_is_multi is distinct from false
     and exists (select 1 from public.poll_votes where post_id = new.id)
  then
    raise exception
      'This poll already has votes and cannot be changed to single-choice.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_single_choice_flip on public.posts;
create trigger trg_protect_single_choice_flip
  before update on public.posts
  for each row execute function public.protect_single_choice_flip();
