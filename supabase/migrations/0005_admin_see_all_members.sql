-- ============================================================
-- 0005_admin_see_all_members.sql
-- Fix: admins couldn't see pending/banned members in the Admin > Members
-- list. The old SELECT policy only exposed the viewer's own row + rows with
-- status='approved', so a 'pending' signup was invisible to admins (you saw
-- yourself, but not the person who just signed up).
--
-- Add is_admin() to the SELECT predicate so admins can read every profile.
-- Non-admins are unaffected: for them is_admin() is false, so they still only
-- see themselves + other approved members.
-- ============================================================

drop policy if exists "profiles_select_own_or_approved" on public.profiles;
create policy "profiles_select_own_admin_or_approved"
  on public.profiles for select
  using (
    id = auth.uid()
    or public.is_admin()
    or (public.is_approved_member() and status = 'approved')
  );