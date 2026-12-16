import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'

const OPTIONS = [
  { value: 'yes', label: 'Yes, I\u2019ll come', active: 'bg-green-600 text-white border-green-600' },
  { value: 'maybe', label: 'Maybe', active: 'bg-amber-500 text-white border-amber-500' },
  { value: 'no', label: 'No, can\u2019t', active: 'bg-rose-600 text-white border-rose-600' },
]

// RSVP yes/no/maybe. One row per member; changing your answer updates the row.
export default function RsvpWidget({ post }) {
  const { profile } = useAuth()
  const [counts, setCounts] = useState({ yes: 0, maybe: 0, no: 0 })
  const [myAnswer, setMyAnswer] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const canRespond = profile?.status === 'approved'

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
    setCounts({
      yes: rows.filter((r) => r.answer === 'yes').length,
      maybe: rows.filter((r) => r.answer === 'maybe').length,
      no: rows.filter((r) => r.answer === 'no').length,
    })
    setMyAnswer(rows.find((r) => r.user_id === profile?.id)?.answer ?? null)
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

      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((opt) => {
          const active = myAnswer === opt.value
          return (
            <button
              key={opt.value}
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
          )
        })}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}
