import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

// Daily keep-alive (see the cron schedule in vercel.json): one tiny query
// keeps the Supabase free-tier project from pausing after ~a week idle.
// Doubles as a cheap site/DB health probe.
export default function handler() {
  return supabase.from('profiles').select('id').limit(1).then(({ error }) => {
    if (error) {
      return Response.json({ ok: false, error: error.message }, { status: 500 })
    }
    return Response.json({ ok: true })
  })
}