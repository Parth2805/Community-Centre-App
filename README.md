# Community Website + PWA

A low-cost, installable web app + PWA for a ~500–600 member community.
Members sign in with email; new accounts are **approved by an admin** (spam-free).
Admins publish news/events (headline, image, description) with optional **polls** and **RSVPs**.

**Stack:** React + Vite + Tailwind CSS · Supabase (Postgres, Auth, Storage, RLS) · Vercel (hosting) · installable PWA.
**Cost:** ~$0/month (free tiers) + ~$15/year for a custom domain.

---

## Features
- 🔐 Email + password auth, `pending → approved` gate, ban/demote from the dashboard
- 📰 Admin-only news & events feed with image upload
- 📌 Pinned posts — admins pin from the posts table; pinned posts sort to the top of the feed
- 📊 Polls (single or multi-choice, one-vote-per-user, live tally, optional auto-close)
- ✅ RSVP (yes / maybe / no, changeable, live counts)
- 📈 Live counts — poll & RSVP results update in real time via Supabase Realtime
- 📅 Events calendar — month-grid `/events` page (dots, today highlighted, ←/→ to flip months)
- 📲 Installable PWA (home-screen icon, offline shell) + About/centre page
- 🔒 All authorization enforced in Postgres via Row Level Security — nothing sensitive in the client

---

## 1. Local development

> Requires **Node.js 18+**.

```bash
# 1) Install dependencies
npm install

# 2) Create your .env from the example
cp .env.example .env        # (Windows: copy .env.example .env)

# 3) Start the dev server
npm run dev
```

Fill in `.env` with your Supabase **URL** and **anon key**
(Supabase Dashboard → Project Settings → API).

---

## 2. Set up Supabase (free tier)

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the two migration files **in order**:
   - `supabase/migrations/0001_schema.sql`
   - `supabase/migrations/0002_rls_storage.sql`
   (These create the tables, RLS policies, triggers and the `post-images` bucket.)
3. Make **yourself** an admin (you can't approve yourself):

   ```sql
   update public.profiles
   set role = 'admin', status = 'approved'
   where email = 'YOUR_EMAIL@example.com';
   ```
4. (Recommended) Auth settings → keep **Enable Email Confirmations** on for an extra anti-spam layer.
5. Note your project's **URL** and **anon public key** into `.env`.

> **Free-tier gotcha:** Supabase pauses a project after ~1 week of inactivity.
> The app's regular use keeps it awake; if you expect idle weeks, set a
> [site ping](https://supabase.com/docs/guides/platform/limits#project-pause) or a cron that
> hits your deployed site. A Vercel Cron is already configured for this:
> `vercel.json` schedules `/api/health` daily (see `api/health.js`), which runs one tiny query
> against the database. It works on the free plan — no paid add-on needed.

---

## 3. Make it yours

- **Community name:** set `VITE_COMMUNITY_NAME` in `.env` (also used for the PWA manifest),
  or update `src/lib/config.js`.
- **Branding/About text:** edit `src/lib/config.js` (address, temple hours, contacts).
- **Favicon / app icon:** replace `public/icon.svg`.

---

## 4. Deploy (Vercel — free)

1. Push this folder to a GitHub repository.
2. In Vercel: **Import Project** → framework preset **Vite**.
3. Add environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_COMMUNITY_NAME`.
4. Deploy. (SPA routing is handled by the included `vercel.json`.)
5. Point your ~$15/yr domain at Vercel when you have one.

Install the PWA by opening the site → browser menu → **Install app** / **Add to Home Screen**.

---

## Project structure

```
src/
  components/     UI: Navbar, PostCard, PollWidget, RsvpWidget, PostForm, tables, guards
  pages/          Home, Events, Login, Signup, PendingApproval, AdminDashboard, NewPost, EditPost, About
  context/        AuthContext (session + profile)
  lib/            supabase client, site config, useTableRealtime (live poll/RSVP counts)
supabase/migrations/   SQL: schema, RLS, storage, realtime  (run these in the SQL editor)
```

> **Realtime:** `supabase/migrations/0012_realtime_counts.sql` adds the `rsvps`
> and `poll_votes` tables to the default Realtime publication so the poll and
> RSVP widgets update the moment anyone votes/RSVPs (RLS still filters the
> broadcast to approved members). Run it once from the SQL editor.

## Data model
- `profiles` — user + `role` (admin/member) + `status` (pending/approved/banned)
- `posts` — headline, description, image, event date/location, poll & RSVP flags
- `poll_votes` — one row per (post, user, option); single-choice polls are limited to one row per user by the unique index in `supabase/migrations/0010_poll_one_vote.sql` (multi-choice keeps one row per option)
- `rsvps` — one row per (post, user) with answer yes/no/maybe

---

## Push notifications (new-post alerts)

Members get a push notification whenever a new post is published (the
author is excluded). Setup, once only:

1. **Deploy the Edge Function** — Supabase Dashboard → **Edge Functions** →
   **New** → name it `notify-new-post` → paste
   `supabase/functions/notify-new-post/index.ts` → **Deploy**.
2. **Add its secrets** (Function Settings):
   - `VAPID_PUBLIC` — the value of `VITE_VAPID_PUBLIC` from `.env`
   - `VAPID_PRIVATE` — the private half of the VAPID key pair (see the
     generated keys in the chat where this feature was built; keep it out
     of the repo — never commit it)
   - `VAPID_SUBJECT` — e.g. `mailto:you@example.com`
3. **Run the migration** — `supabase/migrations/0007_push_notifications.sql`
   in the SQL editor, then store the auth token (admin-only `settings` row):
   ```sql
   insert into public.settings (key, value)
   values ('notify_auth_token', '<service_role key>')   -- Project Settings → API
   on conflict (key) do update set value = excluded.value;
   ```
4. **Redeploy the site** (Vercel) and add `VITE_VAPID_PUBLIC` to its env vars
   (same value as `.env`).

Members are subscribed automatically on their next visit (one browser prompt).
To test: publish a post from the admin dashboard on a phone that has the app
installed and notifications allowed — you should get a notification within a
few seconds. Clicking it opens the post.

> Push only reaches *installed/registered* apps on the device's OS network —
> Chrome/Edge on Android and desktop, Safari on iOS/macOS. It does not work
> in private-browsing windows.

---

## Future work / TODO

### Notification prompt UX (parked 2026-12)

**Background:** the notification permission prompt can appear on every
login. This is *not* a code bug — `src/lib/push.js` correctly asks only when
`Notification.permission === 'default'`. The repeat prompt means the browser
isn't persisting the decision, typically caused by:

- **Origin mismatch** — permission is stored per origin: `localhost:5173`
  (dev) ≠ production domain. Allowing it on one does not carry to the other.
- **Chrome/Edge auto-revocation** — after ~30 days with no notification
  displayed, permission silently reverts to `'default'` (a low-traffic
  community hits this easily).
- **Incognito** — permission decisions never persist there.
- **Android PWA standalone context** — the installed app may report
  `'default'` until notifications are enabled in the OS settings
  (long-press icon → App info → Notifications → Enable).

**Diagnose:** open `chrome://settings/content/notifications` (or the Safari /
Edge equivalent) while signed in, and check the entry for the exact origin in
the URL bar (log `location.origin` + `Notification.permission` in the console).

**Planned improvements** (`src/App.jsx` L34–43, `src/lib/push.js` L27–64):

1. Replace the silent auto-prompt with an explicit in-app opt-in banner
   ("Enable notifications so you never miss an event — [Enable] / [Not now]"),
   with a `localStorage` flag (e.g. `notif_prompt_dismissed`) so "Not now"
   doesn't re-nag.
2. Add `console.debug('[push]', location.origin, Notification.permission)`
   in `subscribeToPush` for self-diagnosis.
3. Android PWA hint: detect `display-mode: standalone` + permission
   `'default'` → point the user to the OS-level notification settings.
4. ~~Minor: the `denied` branch in `App.jsx` re-runs `unsubscribeFromPush(user.id)`
   (a DB delete) on every visit — guard it (once-per-session or `localStorage`).~~
   **Done** — `App.jsx` now stores a `push_cleanup_done` flag keyed by user id,
   so the cleanup happens once per browser.

---

## Roadmap (deferred)
Gujarati localization (all copy is centralized in `config.js` + components), hall-booking,
photo gallery, Capacitor app-store listing.
