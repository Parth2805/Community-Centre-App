import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDateTime, isPast } from '../utils/format.js'
import { namesById, whoLiked } from '../lib/names.js'
import { useHold } from '../lib/useHold.js'
import { useTableRealtime } from '../lib/useTableRealtime.js'

// A single-choice or multi-choice poll. Enforces one-vote-per-user for
// single-choice via the unique index in 0010_poll_one_vote.sql: casting a
// vote is a single atomic upsert, so a double-tap can't leave two votes.
export default function PollWidget({ post }) {
  const { profile } = useAuth()
  const [votes, setVotes] = useState([])
  const [names, setNames] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const options = post.poll_options || []
  const closed = isPast(post.poll_closes_at)
  const canVote = !closed && profile?.status === 'approved'

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('poll_votes')
      .select('option, user_id')
      .eq('post_id', post.id)
    if (error) {
      setError(error.message)
      return
    }
    const rows = data || []
    setVotes(rows)
    setNames(await namesById(rows.map((v) => v.user_id)))
  }, [post.id])

  useEffect(() => {
    load()
  }, [load])

  // Live results: reload when anyone else votes on this post (see
  // 0012_realtime_counts.sql for the publication).
  useTableRealtime({
    table: 'poll_votes',
    filter: `post_id=eq.${post.id}`,
    reload: load,
  })

  const counts = options.reduce((acc, opt) => {
    acc[opt] = votes.filter((v) => v.option === opt).length
    return acc
  }, {})
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const myVotes = votes.filter((v) => v.user_id === profile?.id).map((v) => v.option)

  async function vote(option) {
    if (!canVote) return
    setBusy(true)
    setError(null)
    try {
      if (post.poll_is_multi) {
        // Toggle this option on/off.
        const existing = votes.find((v) => v.option === option && v.user_id === profile.id)
        if (existing) {
          await supabase
            .from('poll_votes')
            .delete()
            .eq('post_id', post.id)
            .eq('option', option)
            .eq('user_id', profile.id)
        } else {
          await supabase
            .from('poll_votes')
            .insert({ post_id: post.id, option, user_id: profile.id })
        }
      } else {
        // Single choice: replace whatever I had with this option, atomically.
        // The unique index in 0010_poll_one_vote.sql guarantees one row per
        // user on single-choice polls, so upsert (ignore on conflict) is one
        // safe request — no delete-then-insert race window.
        await supabase
          .from('poll_votes')
          .upsert({ post_id: post.id, option, user_id: profile.id }, {
            onConflict: 'post_id,user_id',
            ignoreDuplicates: true,
          })
      }
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-700">
          {post.poll_is_multi ? 'Poll (select all that apply)' : 'Poll'}
        </h4>
        <span className="text-xs text-slate-500">
          {total} vote{total === 1 ? '' : 's'}
        </span>
      </div>

      <div className="space-y-3">
        {options.map((opt) => (
          <PollOption
            key={opt}
            opt={opt}
            isMulti={!!post.poll_is_multi}
            canVote={canVote}
            busy={busy}
            selected={myVotes.includes(opt)}
            pct={total ? Math.round((counts[opt] / total) * 100) : 0}
            voterIds={votes.filter((v) => v.option === opt).map((v) => v.user_id)}
            voterNames={votes
              .filter((v) => v.option === opt)
              .map((v) => names[v.user_id])
              .filter(Boolean)}
            onVote={vote}
          />
        ))}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {post.poll_closes_at && (
        <p className={`mt-2 text-xs ${closed ? 'text-slate-500' : 'text-slate-400'}`}>
          {closed
            ? `Poll closed on ${formatDateTime(post.poll_closes_at)}.`
            : `Poll closes ${formatDateTime(post.poll_closes_at)}.`}
        </p>
      )}
    </div>
  )
}

// One poll option, styled like the LikeButton: a quick tap/press casts the
// vote; hover shows who voted here (desktop) and hold ~½s opens the full
// who-voted list right below the option (touch).
function PollOption({ opt, isMulti, canVote, busy, selected, pct, voterIds, voterNames, onVote }) {
  const [open, setOpen] = useState(false)

  const { bind, holdFired } = useHold(() => setOpen(true), {
    enabled: voterIds.length > 0 && !busy && canVote,
  })

  function onClick() {
    if (holdFired.current) {
      holdFired.current = false
      return
    }
    onVote(opt)
  }

  return (
    <div>
      <button
        type="button"
        disabled={!canVote || busy}
        onClick={onClick}
        {...bind}
        aria-pressed={selected}
        title={voterNames.length ? `Voted by: ${whoLiked(voterNames)}` : undefined}
        className={`relative w-full overflow-hidden rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          voterIds.length > 0 ? 'cursor-help' : ''
        } ${
          selected
            ? 'border-orange-500 bg-orange-50 text-orange-900'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        <span
          className="absolute inset-y-0 left-0 bg-orange-100"
          style={{ width: `${pct}%` }}
          aria-hidden
        />
        <span className="relative flex items-center justify-between">
          <span>
            {isMulti && (
              <span className="mr-2 inline-block h-4 w-4 rounded border border-slate-300 align-middle" />
            )}
            {!isMulti && (
              <span
                className={`mr-2 inline-block h-4 w-4 rounded-full border align-middle ${
                  selected ? 'border-orange-600' : 'border-slate-300'
                }`}
              >
                {selected && <span className="block h-2 w-2 translate-x-[2px] translate-y-[2px] rounded-full bg-orange-600" />}
              </span>
            )}
            {opt}
          </span>
          <span className="font-medium text-slate-500">{pct}%</span>
        </span>
      </button>
      {open && voterIds.length > 0 && (
        <div className="relative mt-1.5 max-w-[16rem] rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close who-voted list"
            className="absolute right-1 top-1 rounded px-1 text-xs text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
          <p className="pr-4 text-xs font-semibold text-slate-400">Voted by</p>
          <p className="mt-1 max-h-32 overflow-y-auto text-xs leading-relaxed text-slate-600">
            {voterNames.length ? voterNames.join(', ') : 'No visible votes yet'}
          </p>
        </div>
      )}
    </div>
  )
}
