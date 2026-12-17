import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { namesById } from '../lib/names.js'
import { formatDateTime, isPast } from '../utils/format.js'

const OPTIONS = [
  { value: 'yes', label: 'Yes, I\u2019ll come', active: 'bg-green-600 text-white border-green-600' },
  { value: 'maybe', label: 'Maybe', active: 'bg-amber-500 text-white border-amber-500' },
  { value: 'no', label: 'No, can\u2019t', active: 'bg-rose-600 text-white border-rose-600' },
]

// RSVP yes/no/maybe. One row per member; changing your answer updates the row.
export default function RsvpWidget({ post }) {
  const { profile } = useAuth()
  const [answers, setAnswers] = useState([])
  const [counts, setCounts] = useState({ yes: 0, maybe: 0, no: 0 })
  const [names, setNames] = useState({})
  const [revealed, setRevealed] = useState({})
  const [myAnswer, setMyAnswer] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const closed = isPast(post.rsvp_closes_at)
  const canRespond = !closed && profile?.status === 'approved'

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('rsvps')
      .select('answer, user_id')
      .eq('post_id', post.id)
    if (error) {
      setError(error.message)
      return
    }
    const rows = data || []
    setAnswers(rows)
    setCounts({
      yes: rows.filter((r) => r.answer === 'yes').length,
      maybe: rows.filter((r) => r.answer === 'maybe').length,
      no: rows.filter((r) => r.answer === 'no').length,
    })
    setMyAnswer(rows.find((r) => r.user_id === profile?.id)?.answer ?? null)
    setNames(await namesById(rows.map((r) => r.user_id)))
  }, [post.id, profile?.id])

  useEffect(() => {
    load()
  }, [load])

  async function choose(answer) {
    if (!canRespond) return
    setBusy(true)
    setError(null)
    const { error } = await supabase.from('rsvps').upsert(
      {
        post_id: post.id,
        user_id: profile.id,
        answer,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'post_id,user_id' }
    )
    if (error) setError(error.message)
    else await load()
    setBusy(false)
  }

  const total = counts.yes + counts.maybe + counts.no

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-700">Will you be there?</h4>
        <span className="text-xs text-slate-500">{total} RSVP{total === 1 ? '' : 's'}</span>
      </div>

      <div className="flex flex-wrap gap-3">
        {OPTIONS.map((opt) => {
          const active = myAnswer === opt.value
          const voterIds = answers.filter((r) => r.answer === opt.value).map((r) => r.user_id)
          const voterNames = voterIds.map((id) => names[id]).filter(Boolean)
          return (
            <div key={opt.value} className="flex flex-col">
              <button
                type="button"
                disabled={!canRespond || busy}
                onClick={() => choose(opt.value)}
                className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  active ? opt.active : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
                <span className={`ml-2 text-xs ${active ? 'opacity-90' : 'text-slate-400'}`}>
                  {counts[opt.value]}
                </span>
              </button>
              <button
                type="button"
                disabled={voterIds.length === 0}
                onClick={() => setRevealed((r) => ({ ...r, [opt.value]: !r[opt.value] }))}
                className="mt-1 text-left text-xs text-slate-400 transition-colors hover:text-slate-600 disabled:cursor-default disabled:opacity-40"
              >
                {revealed[opt.value] ? 'hide who' : `who (${voterIds.length})`}
              </button>
              {revealed[opt.value] && (
                <p className="mt-1 max-w-[16rem] text-xs text-slate-500">
                  {voterNames.length ? voterNames.join(', ') : 'No visible answers yet'}
                </p>
              )}
            </div>
          )
        })}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {post.rsvp_closes_at && (
        <p className={`mt-2 text-xs ${closed ? 'text-slate-500' : 'text-slate-400'}`}>
          {closed
            ? `RSVP closed on ${formatDateTime(post.rsvp_closes_at)}.`
            : `RSVP closes ${formatDateTime(post.rsvp_closes_at)}.`}
        </p>
      )}
    </div>
  )
}
