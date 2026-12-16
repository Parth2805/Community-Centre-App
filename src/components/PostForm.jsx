import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { toLocalInputValue } from '../utils/format.js'
import ImageUploader from './ImageUploader.jsx'
import PollOptionsEditor from './PollOptionsEditor.jsx'

// Shared create/edit form for a post. Pass `post` to edit an existing one.
export default function PostForm({ post = null }) {
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [headline, setHeadline] = useState(post?.headline || '')
  const [description, setDescription] = useState(post?.description || '')
  const [eventDate, setEventDate] = useState(toLocalInputValue(post?.event_date))
  const [location, setLocation] = useState(post?.location || '')
  const [imageUrl, setImageUrl] = useState(post?.image_url || null)
  const [hasRsvp, setHasRsvp] = useState(!!post?.has_rsvp)
  const [hasPoll, setHasPoll] = useState(!!post?.has_poll)
  const [poll, setPoll] = useState({
    multi: !!post?.poll_is_multi,
    options: post?.poll_options?.length ? post.poll_options : ['Option 1', 'Option 2'],
    closesAt: toLocalInputValue(post?.poll_closes_at),
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const field =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200'

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (hasPoll && poll.options.filter((o) => o.trim()).length < 2) {
      setError('Please provide at least 2 poll options.')
      return
    }
    setBusy(true)
    const payload = {
      headline: headline.trim(),
      description: description.trim(),
      event_date: eventDate ? new Date(eventDate).toISOString() : null,
      location: location.trim() || null,
      image_url: imageUrl,
      has_rsvp: hasRsvp,
      has_poll: hasPoll,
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

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={hasRsvp} onChange={(e) => setHasRsvp(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Enable RSVP (yes / maybe / no)
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={hasPoll} onChange={(e) => setHasPoll(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Add a poll
        </label>
      </div>

      {hasPoll && <PollOptionsEditor value={poll} onChange={setPoll} />}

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
