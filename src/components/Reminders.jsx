import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { isPast } from '../utils/format.js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

// Admin panel for sending a per-post push reminder.
// Targeting, exclusivity and eligibility are all enforced server-side
// by the `admin-reminder` Edge Function — this UI just picks a post
// and sends.
export default function Reminders() {
  const [posts, setPosts] = useState(null)
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('posts')
      .select('id, headline, has_rsvp, has_poll, rsvp_closes_at, poll_closes_at')
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setPosts(data || [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const post = (posts || []).find((p) => p.id === selected)

  async function send() {
    if (!post) return
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      const session = await supabase.auth.getSession()
      const token = session.data.session?.access_token
      if (!token) throw new Error('Not signed in as admin')
      const res = await fetch(`${SUPABASE_URL}/functions/v1/admin-reminder`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ post_id: post.id }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || data?.message || `HTTP ${res.status}`)
      setResult(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const targetHint = post
    ? post.has_rsvp
      ? 'All approved members who have not RSVP\u2019d yet (excluding the post creator).'
      : post.has_poll
        ? 'All approved members who have not voted yet (excluding the post creator).'
        : 'All approved members (excluding the post creator).'
    : ''

  const blocked = post && (post.has_rsvp ? isPast(post.rsvp_closes_at) : isPast(post.poll_closes_at))

  if (!posts) {
    return <p className="py-8 text-center text-sm text-slate-500">Loading posts…</p>
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Send a post reminder</h3>
        <p className="mb-4 text-xs text-slate-500">
          Push notification to members who have not yet acted on the selected post.
        </p>

        <label className="mb-1 block text-sm font-medium text-slate-700">Post</label>
        <select
          value={selected}
          onChange={(e) => {
            setSelected(e.target.value)
            setResult(null)
          }}
          className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
        >
          <option value="">Select a post…</option>
          {posts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.headline}
              {p.has_rsvp ? ' · RSVP' : p.has_poll ? ' · Poll' : ''}
            </option>
          ))}
        </select>

        {post && (
          <div className="mb-3 rounded-lg bg-slate-50 p-3 text-sm">
            <p className="font-medium text-slate-700">{post.headline}</p>
            <p className="mt-1 text-xs text-slate-500">{targetHint}</p>
            {blocked && (
              <p className="mt-1 text-xs text-amber-600">
                Note: this post's {post.has_rsvp ? 'RSVP' : 'poll'} is already closed — members can
                no longer act on it, so a reminder may not be useful.
              </p>
            )}
          </div>
        )}

        {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {result && (
          <div className="mb-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
            {result.sent !== undefined
              ? `Sent to ${result.sent} device${result.sent === 1 ? '' : 's'} (expired: ${result.expired ?? 0}).`
              : `Result: ${JSON.stringify(result)}`}
          </div>
        )}

        <button
          type="button"
          disabled={!post || busy}
          onClick={send}
          className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          {busy ? 'Sending…' : 'Send reminder'}
        </button>
      </div>
    </div>
  )
}