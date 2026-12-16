import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { namesById, whoLiked } from '../lib/names.js'

// Like / unlike for plain posts (no RSVP, no poll).
// One row per member in the `likes` table; toggling off deletes the row.
// Desktop: hover the button to see who liked it.
// Touch: quick tap likes/unlikes; hold ~½s to open the who-liked list.
const HOLD_MS = 450
const MOVE_SLOP = 10

export default function LikeButton({ post }) {
  const { profile } = useAuth()
  const [liked, setLiked] = useState(false)
  const [count, setCount] = useState(0)
  const [names, setNames] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [listOpen, setListOpen] = useState(false)
  const holdTimer = useRef(null)
  const holdFired = useRef(false)
  const startPos = useRef(null)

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

  function clearHold() {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
  }

  // Long-press (hold) reveals the who-liked list; a quick tap still toggles.
  function onPointerDown(e) {
    if (count === 0 || busy || !canLike) return
    startPos.current = { x: e.clientX, y: e.clientY }
    clearHold()
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null
      holdFired.current = true
      setListOpen(true)
      if (navigator.vibrate) navigator.vibrate(30)
    }, HOLD_MS)
  }

  function onPointerMove(e) {
    if (!holdTimer.current || !startPos.current) return
    if (Math.hypot(e.clientX - startPos.current.x, e.clientY - startPos.current.y) > MOVE_SLOP) {
      clearHold()
    }
  }

  function onClick() {
    if (holdFired.current) {
      holdFired.current = false
      return
    }
    toggle()
  }

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        disabled={!canLike || busy}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={clearHold}
        onPointerCancel={clearHold}
        onContextMenu={(e) => {
          if (count > 0) e.preventDefault()
        }}
        aria-pressed={liked}
        title={
          error
            ? `Like failed: ${error}`
            : count > 0
              ? `Liked by: ${whoLiked(visibleNames)}`
              : liked
                ? 'Unlike'
                : 'Like'
        }
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          count > 0 ? 'cursor-help' : ''
        } ${
          liked
            ? 'border-rose-500 bg-rose-50 text-rose-700'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
        }`}
      >
        <span>{liked ? '❤️' : '🤍'}</span>
        <span>{count}</span>
      </button>
      {listOpen && count > 0 && (
        <div className="relative mt-1.5 max-w-[16rem] rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
          <button
            type="button"
            onClick={() => setListOpen(false)}
            aria-label="Close who-liked list"
            className="absolute right-1 top-1 rounded px-1 text-xs text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
          <p className="pr-4 text-xs font-semibold text-slate-400">Liked by</p>
          <p className="mt-1 max-h-32 overflow-y-auto text-xs leading-relaxed text-slate-600">
            {visibleNames.length ? visibleNames.join(', ') : 'No visible likes yet'}
          </p>
        </div>
      )}
    </div>
  )
}
