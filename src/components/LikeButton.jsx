import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { namesById } from '../lib/names.js'

// Like / unlike for plain posts (no RSVP, no poll).
// One row per member in the `likes` table; toggling off deletes the row.
export default function LikeButton({ post }) {
  const { profile } = useAuth()
  const [liked, setLiked] = useState(false)
  const [count, setCount] = useState(0)
  const [names, setNames] = useState({})
  const [show, setShow] = useState(false)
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
    setNames(await namesById(rows.map((r) => r.user_id)))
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

  const visibleNames = Object.values(names)

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        disabled={!canLike || busy}
        onClick={toggle}
        aria-pressed={liked}
        title={error ? `Like failed: ${error}` : liked ? 'Unlike' : 'Like'}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          liked
            ? 'border-rose-500 bg-rose-50 text-rose-700'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
        }`}
      >
        <span>{liked ? '❤️' : '🤍'}</span>
        <span>{count}</span>
      </button>
      <div className="flex items-start gap-2">
        <button
          type="button"
          disabled={count === 0}
          onClick={() => setShow((s) => !s)}
          className="text-xs text-slate-400 transition-colors hover:text-slate-600 disabled:cursor-default disabled:opacity-40"
        >
          {show ? 'hide who liked' : `who liked (${count})`}
        </button>
        {show && (
          <p className="max-w-[16rem] text-xs text-slate-500">
            {visibleNames.length ? visibleNames.join(', ') : 'No visible likes yet'}
          </p>
        )}
      </div>
    </div>
  )
}
