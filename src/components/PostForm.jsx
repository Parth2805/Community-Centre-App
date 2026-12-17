import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { toLocalInputValue } from '../utils/format.js'
import ImageUploader from './ImageUploader.jsx'
import PollOptionsEditor from './PollOptionsEditor.jsx'

// Shared create/edit form for a post. Pass `post` to edit an existing one.
// Interaction mode is mutually exclusive: 'none' | 'rsvp' | 'poll'.
export default function PostForm({ post = null }) {
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [headline, setHeadline] = useState(post?.headline || '')
  const [description, setDescription] = useState(post?.description || '')
  const [eventDate, setEventDate] = useState(toLocalInputValue(post?.event_date))
  const [location, setLocation] = useState(post?.location || '')
  const [imageUrl, setImageUrl] = useState(post?.image_url || null)
  const [mode, setMode] = useState(post?.has_rsvp ? 'rsvp' : post?.has_poll ? 'poll' : 'none')
  const [rsvpClosesAt, setRsvpClosesAt] = useState(toLocalInputValue(post?.rsvp_closes_at))
  const [poll, setPoll] = useState({
    multi: !!post?.poll_is_multi,
    options: post?.poll_options?.length ? post.poll_options : ['Option 1'],
    closesAt: toLocalInputValue(post?.poll_closes_at),
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const field =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200'

  function handleModeChange(next) {
    if (next === mode) return
    if (post) {
      if (mode === 'rsvp' && next !== 'rsvp' && !confirmRemove('RSVP')) return
      if (mode === 'poll' && next !== 'poll' && !confirmRemove('poll')) return
    }
    setMode(next)
  }

  function confirmRemove(label) {
    return window.confirm(
      `You are removing ${label} from this post.\nAny existing responses will no longer be visible.\nContinue?`
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (mode === 'poll' && poll.options.filter((o) => o.trim()).length < 1) {
      setError('Please provide at least 1 poll option.')
      return
    }
    setBusy(true)
    const hasRsvp = mode === 'rsvp'
    const hasPoll = mode === 'poll'
    const payload = {
      headline: headline.trim(),
      description: description.trim(),
      event_date: eventDate ? new Date(eventDate).toISOString() : null,
      location: location.trim() || null,
      image_url: imageUrl,
      has_rsvp: hasRsvp,
      has_poll: hasPoll,
      rsvp_closes_at: hasRsvp && rsvpClosesAt ? new Date(rsvpClosesAt).toISOString() : null,
      poll_is_multi: hasPoll ? poll.multi : false,
      poll_options: hasPoll ? poll.options.map((o) => o.trim()).filter(Boolean) : [],
      poll_closes_at: hasPoll && poll.closesAt ? new Date(poll.closesAt).toISOString() : null,
      updated_at: new Date().toISOString(),
    }
    const { error } = post
      ? await supabase.from('posts').update(payload).eq('id', post.id)
      : await supabase.from('posts').insert({ ...payload, created_by: profile.id })
    setBusy(false)
    if (error) setError(error.message)
    else navigate('/admin')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Headline *</label>
        <input
          required
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          className={field}
          placeholder="e.g. Navratri 2026 — community dance"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Description *</label>
        <textarea
          required
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={field}
          placeholder="Details, what to bring, program, contact, etc."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Event date & time</label>
          <input type="datetime-local" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className={field} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Location</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} className={field} placeholder="e.g. Community Centre Hall" />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Image</label>
        <ImageUploader value={imageUrl} onChange={setImageUrl} />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">Post interaction</label>
        <div className="space-y-2">
          {[
            { value: 'none', label: 'None' },
            { value: 'rsvp', label: 'RSVP (yes / maybe / no)' },
            { value: 'poll', label: 'Poll' },
          ].map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="interactionMode"
                checked={mode === opt.value}
                onChange={() => handleModeChange(opt.value)}
                className="h-4 w-4 border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      {mode === 'rsvp' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <label className="mb-1 block text-sm font-medium text-slate-700">RSVP closes at (optional)</label>
          <input
            type="datetime-local"
            value={rsvpClosesAt}
            onChange={(e) => setRsvpClosesAt(e.target.value)}
            className={field}
          />
        </div>
      )}

      {mode === 'poll' && <PollOptionsEditor value={poll} onChange={setPoll} />}

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-orange-600 px-5 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {busy ? 'Saving…' : post ? 'Save changes' : 'Publish post'}
        </button>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
