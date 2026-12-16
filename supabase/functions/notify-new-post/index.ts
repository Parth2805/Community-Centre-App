// ============================================================
// Supabase Edge Function: notify-new-post
//
// Called by the `trg_notify_new_post` database trigger whenever a new
// post row is inserted. Fans a Web Push notification out to every
// subscribed member — except the post's own creator.
//
// Deploy (Supabase dashboard):
//   1. Edge Functions → New → name it `notify-new-post` → paste this
//      file → Deploy.
//   2. In that function's Settings add secrets:
//        VAPID_PUBLIC   = the key from this repo's .env (VITE_VAPID_PUBLIC)
//        VAPID_PRIVATE  = the private half of the pair (do NOT commit it)
//        VAPID_SUBJECT  = mailto:your-address@example.com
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

serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  // Only the database trigger (carrying the service role key) may call this.
  const expected = `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""}`;
  if ((req.headers.get("Authorization") ?? "") !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.headline !== "string") {
    return new Response("Missing headline", { status: 400 });
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceRole) return new Response("Missing env", { status: 500 });

  const supabase = createClient(url, serviceRole);

  // Everyone subscribed except the post's creator (dummy UUID if the
  // creator column is null, so no one is filtered out).
  const createdById = body.created_by ?? "00000000-0000-0000-0000-000000000000";
  const { data: subs, error } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .neq("user_id", createdById);
  if (error) return new Response(error.message, { status: 500 });

  const payload = JSON.stringify({
    title: "New post",
    body: body.headline,
    url: body.url ?? "/",
  });

  let sent = 0;
  const gone: string[] = [];
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload
      );
      sent += 1;
    } catch (err: unknown) {
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 410) gone.push(s.endpoint); // device uninstalled → drop it
      else console.error("push failed for", s.endpoint, err);
    }
  }

  if (gone.length) {
    await supabase.from("push_subscriptions").delete().in("endpoint", gone);
  }

  return Response.json({ sent, gone: gone.length });
});