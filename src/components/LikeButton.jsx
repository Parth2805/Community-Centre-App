import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'

// Like / unlike for plain posts (no RSVP, no poll).
// One row per member in the `likes` table; toggling off deletes the row.
export default function LikeButton({ post }) {
  const { profile } = useAuth()
  const [liked, setLiked] = useState(false)
  const [count, setCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const canLike = profile?.status === 'approved'

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('likes')
      .select('user_id')
      .eq('post_id', post.id)
    if (error) {
      setError(error.message)
      return
    }
    const rows = data || []
    setCount(rows.length)
    setLiked(rows.some((r) => r.user_id === profile?.id))
  }, [post.id, profile?.id])

  useEffect(() => {
    load()
  }, [load])

  async function toggle() {
    if (!canLike) return
    setBusy(true)
    setError(null)

    if (liked) {
      const { error } = await supabase
        .from('likes')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', profile.id)
      if (error) setError(error.message)
      else await load()
    } else {
      const { error } = await supabase
        .from('likes')
        .insert({ post_id: post.id, user_id: profile.id })
      if (error) setError(error.message)
      else await load()
    }
    setBusy(false)
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={!canLike || busy}
          onClick={toggle}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            liked
              ? 'border-rose-500 bg-rose-500 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span>{liked ? '❤️' : '🤍'}</span>
          {liked ? 'Liked' : 'Like'}
        </button>
        <span className="text-xs text-slate-500">
          {count} like{count === 1 ? '' : 's'}
        </span>
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}
