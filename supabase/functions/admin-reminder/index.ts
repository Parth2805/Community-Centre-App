// ============================================================
// Supabase Edge Function: admin-reminder
//
// Admin-triggered push reminder for a specific post.
// Fans a Web Push notification out to every subscribed, approved
// member who has NOT yet acted on the post (no RSVP / no poll vote).
//
// Auth: requires the caller to be admin/owner — verified by looking up
// the profiles table (service role) using the user id from the JWT.
// Non-admin calls get 403.
//
// Deploy (Supabase dashboard or Management API):
//   1. Deploy this file as `admin-reminder`.
//   2. Set the same secrets as notify-new-post:
//        VAPID_PUBLIC, VAPID_PRIVATE, VAPID_SUBJECT
// ============================================================

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const webpush = await import("npm:web-push@3.6.7");

const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC");
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE");
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:notifications@example.com";

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);
}

// CORS: this function is called cross-origin from the browser admin UI
// (the Remind action in the Posts table), so every response — including the OPTIONS preflight —
// must carry the right Access-Control-* headers. We wrap the real handler
// below so headers are attached uniformly.
function withCors(req: Request, res: Response): Response {
  const headers = new Headers(res.headers);
  const origin = req.headers.get("Origin");
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "authorization, x-client-info, apikey, content-type");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Expose-Headers", "*");
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

serve(async (req: Request) => withCors(req, await handler(req)));

async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  // --- Auth: extract user id from JWT, verify admin/owner via profiles ---
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  let userId: string | null = null;
  if (token && token.split(".").length === 3) {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    try {
      const decoded = JSON.parse(
        new TextDecoder().decode(Uint8Array.from(atob(payload), (c) => c.charCodeAt(0)))
      ) as { sub?: string; role?: string };
      // `sub` is the user's UUID; `role` is the Postgres role (usually "authenticated")
      userId = decoded.sub ?? null;
    } catch {
      userId = null;
    }
  }
  if (!userId) {
    return new Response("Missing or invalid token", { status: 401 });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceRole) return new Response("Missing env", { status: 500 });

  const supabase = createClient(url, serviceRole);

  // Look up the caller's profile and require admin/owner (mirrors is_admin()).
  const { data: prof, error: profErr } = await supabase
    .from("profiles")
    .select("id, role, status")
    .eq("id", userId)
    .single();
  if (
    profErr ||
    !prof ||
    (prof.role !== "admin" && prof.role !== "owner") ||
    prof.status !== "approved"
  ) {
    return new Response("Admin or owner access required", { status: 403 });
  }

  // --- Parse body ---
  const body = await req.json().catch(() => null);
  if (!body || typeof body.post_id !== "string") {
    return new Response("Missing post_id", { status: 400 });
  }

  // --- Load the post ---
  const { data: post, error: postErr } = await supabase
    .from("posts")
    .select("id, headline, has_rsvp, has_poll, created_by")
    .eq("id", body.post_id)
    .single();
  if (postErr || !post) {
    return new Response("Post not found", { status: 404 });
  }

  // --- Build reminder text ---
  let actionText = "Respond to the event";
  if (post.has_rsvp) actionText = "RSVP for the event";
  else if (post.has_poll) actionText = "Vote in the poll";
  const postUrl = "/post/" + post.id;

  // --- Find target users: approved members who haven't acted yet ---
  let targetUserIds: string[] = [];
  const createdById: string | null = post.created_by ?? null;

  const { data: allProfiles, error: listErr } = await supabase
    .from("profiles")
    .select("id")
    .eq("status", "approved");
  if (listErr) return new Response(listErr.message, { status: 500 });

  const allApproved = (allProfiles || []).map((p: { id: string }) => p.id);

  if (post.has_rsvp) {
    const { data: rsvpUsers } = await supabase
      .from("rsvps")
      .select("user_id")
      .eq("post_id", post.id);
    const acted = new Set((rsvpUsers || []).map((r: { user_id: string }) => r.user_id));
    targetUserIds = allApproved.filter((id: string) => !acted.has(id) && id !== createdById);
  } else if (post.has_poll) {
    const { data: votedUsers } = await supabase
      .from("poll_votes")
      .select("user_id")
      .eq("post_id", post.id);
    const acted = new Set((votedUsers || []).map((v: { user_id: string }) => v.user_id));
    targetUserIds = allApproved.filter((id: string) => !acted.has(id) && id !== createdById);
  } else {
    targetUserIds = allApproved.filter((id: string) => id !== createdById);
  }

  if (targetUserIds.length === 0) {
    return Response.json({ sent: 0, reason: "No eligible recipients" });
  }

  // --- Get push subscriptions for target users ---
  const { data: subs, error: subErr } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .in("user_id", targetUserIds);
  if (subErr) return new Response(subErr.message, { status: 500 });

  if (!subs || subs.length === 0) {
    return Response.json({ sent: 0, reason: "No push subscriptions for target users" });
  }

  // --- Send push notifications ---
  const payload = JSON.stringify({
    title: "Reminder",
    body: post.headline + " — " + actionText,
    url: postUrl,
  });

  let sent = 0;
  const gone: string[] = [];
  for (const s of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload
      );
      sent += 1;
    } catch (err: unknown) {
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 410) gone.push(s.endpoint);
      else console.error("push failed for", s.endpoint, err);
    }
  }

  if (gone.length) {
    await supabase.from("push_subscriptions").delete().in("endpoint", gone);
  }

  return Response.json({ sent, expired: gone.length });
}