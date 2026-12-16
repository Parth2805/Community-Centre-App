import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
// Browser-safe Supabase key. Prefer the publishable key (sb_publishable_...);
// the legacy anon key also works. Never use the secret key here.
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY

// This key is safe to ship to the browser: it has no special privileges and all
// authorization is enforced by Postgres Row Level Security + storage policies.
export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
