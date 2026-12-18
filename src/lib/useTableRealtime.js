import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'

// Subscribe to Realtime changes on one table (already added to the
// `supabase_realtime` publication in 0012_realtime_counts.sql) and reload
// the widget's data whenever any INSERT/UPDATE/DELETE touches it.
//
// - The channel is named per table+post so two widgets on the same page
//   don't collide; Supabase cleans the channel out of the client on
//   unsubscribe (no stale channels leaking across posts).
// - RLS still applies to broadcasts: only rows the subscriber is allowed
//   to see generate events (rsvp_select_approved / votes_select_approved).
// - While a load is in flight (e.g. right after you RSVP), incoming events
//   just reset the debounce instead of stacking requests — the in-flight
//   query already reflects the latest committed state.
export function useTableRealtime({ table, filter, reload, debounceMs = 300 }) {
  const loadInFlight = useRef(false)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const channel = supabase
      .channel(`rt-${table}-${filter}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter },
        () => setPending(true)
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [table, filter])

  // Debounce bursts of changes (e.g. admin deletes 3 RSVPs at once) into
  // one reload.
  useEffect(() => {
    if (!pending) return
    const t = setTimeout(() => {
      setPending(false)
      if (loadInFlight.current) return // in-flight load already covers this
      loadInFlight.current = true
      reload()
        .catch(() => {})
        .finally(() => {
          loadInFlight.current = false
        })
    }, debounceMs)
    return () => clearTimeout(t)
  }, [pending, reload, debounceMs])
}