import { supabase } from './supabase.js'

const KEY = 'require_approval'

// Read the approval setting. Falls back to `true` (approval required)
// if the row is missing, so the UI mirrors the trigger's fail-safe.
export async function getApprovalSetting() {
  const { data, error } = await supabase
    .from('settings')
    .select('value')
    .eq('key', KEY)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ? data.value === 'true' : true
}

// Write the approval setting (upserts in case the row was deleted).
// Returns the value now stored.
export async function setApprovalSetting(requireApproval, userId) {
  const { data, error } = await supabase
    .from('settings')
    .upsert(
      {
        key: KEY,
        value: requireApproval ? 'true' : 'false',
        updated_by: userId || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    )
    .select('value')
    .single()
  if (error) throw new Error(error.message)
  return data.value === 'true'
}
