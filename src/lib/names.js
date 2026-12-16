import { supabase } from './supabase.js'

// "Priya, Rahul and 10 more" — keep hover tooltips short.
export function whoLiked(names) {
  if (!names || names.length === 0) return 'No likes yet'
  if (names.length <= 8) return names.join(', ')
  return `${names.slice(0, 8).join(', ')} and ${names.length - 8} more`
}

// Resolve a list of user ids to display names for the current member.
// RLS on `profiles` ensures only names you're allowed to see are returned, so
// any id you can't see (e.g. a banned member) is simply absent from the map.
export async function namesById(ids) {
  const unique = [...new Set(ids || [])].filter(Boolean)
  if (unique.length === 0) return {}
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .in('id', unique)
  const map = {}
  for (const p of data || []) {
    map[p.id] = p.full_name || p.email || 'Member'
  }
  return map
}