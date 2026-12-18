import { useState } from 'react'
import { Link } from 'react-router-dom'
import { whoLiked } from '../lib/names.js'
import { useHold } from '../lib/useHold.js'
import { isPast } from '../utils/format.js'
import { roleNameClass } from '../utils/roles.js'

const btn = 'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50'
const chip = 'inline-flex cursor-help items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600'

const EMPTY_STATS = {
  likes: 0,
  likeNames: [],
  rsvp: { yes: 0, maybe: 0, no: 0 },
  rsvpNames: { yes: [], maybe: [], no: [] },
  votes: 0,
  poll: {},
  pollNames: {},
}

// Compact activity chip in the Posts table.
// Desktop: hover for a quick summary tooltip. Touch: hold ~½s to open the
// full who-did-it list right below the chip (a quick tap does nothing).
function HoldChip({ tip, label, rows, emptyText, open, onOpen, onClose }) {
  const { bind, holdFired } = useHold(onOpen)
  return (
    <span className="inline-flex flex-col items-start">
      <span
        className={chip}
        title={tip}
        {...bind}
        onClick={() => {
          if (holdFired.current) holdFired.current = false
        }}
      >
        {label}
      </span>
      {open && (
        <span className="relative mt-1.5 block max-w-[16rem] rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close list"
            className="absolute right-1 top-1 rounded px-1 text-xs text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
          <span className="block max-h-32 overflow-y-auto pr-4 text-xs leading-relaxed text-slate-600">
            {rows.length ? (
              rows.map((row) => (
                <span key={row.label} className="block">
                  <span className="font-semibold text-slate-500">{row.label}: </span>
                  {row.names.join(', ')}
                </span>
              ))
            ) : (
              emptyText
            )}
          </span>
        </span>
      )}
    </span>
  )
}

// Per-row "Send reminder" cell. The actual fetch lives in the parent
// (AdminDashboard.remindPost) — this component just tracks per-row
// busy/result/error state and renders the button + inline feedback.
// Feedback stays visible until the admin triggers the next action.
function RemindCell({ post, onRemind }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const closed =
    (post.has_rsvp && isPast(post.rsvp_closes_at)) ||
    (post.has_poll && isPast(post.poll_closes_at))

  const tip = post.has_rsvp
    ? `Notify approved members who haven't RSVP'd yet`
    : post.has_poll
      ? `Notify approved members who haven't voted yet`
      : 'Notify all approved members'

  async function send() {
    setBusy(true)
    setResult(null)
    setError(null)
    try {
      const data = await onRemind(post)
      setResult(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <td className="px-4 py-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={send}
          title={closed ? `${tip} — note: already closed` : tip}
          className={`${btn} bg-sky-100 text-sky-700 hover:bg-sky-200 disabled:opacity-50`}
        >
          {busy ? 'Sending…' : 'Send'}
        </button>
        {result && (
          <span className="whitespace-nowrap text-xs text-green-700">
            ✓ {result.sent !== undefined ? `${result.sent} sent` : 'OK'}
          </span>
        )}
        {error && <span className="whitespace-nowrap text-xs text-red-600">✗ {error}</span>}
      </div>
    </td>
  )
}

// Per-row Pin/Unpin cell. Pinned posts sort to the top of the feed.
// The actual fetch lives in the parent (AdminDashboard.togglePin) — this
// component just tracks busy state and renders the toggle button.
function PinCell({ post, onTogglePin }) {
  const [busy, setBusy] = useState(false)

  async function toggle() {
    setBusy(true)
    try {
      await onTogglePin(post)
    } finally {
      setBusy(false)
    }
  }

  return (
    <td className="px-4 py-3">
      <button
        type="button"
        disabled={busy}
        onClick={toggle}
        title={post.is_pinned ? 'Unpin from the top of the feed' : 'Pin to the top of the feed'}
        className={`${btn} ${
          post.is_pinned
            ? 'bg-orange-100 text-orange-700 hover:bg-orange-200'
            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
        } disabled:opacity-50`}
      >
        {busy ? '…' : post.is_pinned ? '📌 Pinned' : 'Pin'}
      </button>
    </td>
  )
}

// Table of posts with activity counts and edit / delete actions.
// Desktop: hover a chip in the Activity column for its breakdown.
// Touch: hold a chip to open the full list. Headline links to the public post.
export default function PostsTable({ posts, busyId, onDelete, onRemind, onTogglePin }) {
  const [open, setOpen] = useState(null) // { id, kind } — at most one revealed list at a time

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
        No posts yet.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Headline</th>
            <th className="px-4 py-3">Activity</th>
            <th className="px-4 py-3">By</th>
            <th className="px-4 py-3">Pin</th>
            <th className="px-4 py-3">Remind</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {posts.map((p) => {
            const s = p.stats || EMPTY_STATS
            const rsvpTotal = s.rsvp.yes + s.rsvp.maybe + s.rsvp.no
            const pollBreakdown = Object.entries(s.poll)
              .map(([opt, n]) => `${opt} ${n}`)
              .join(' · ')
            const showAny = s.likes > 0 || p.has_rsvp || p.has_poll
            const isOpen = (kind) => open?.id === p.id && open?.kind === kind
            const openKind = (kind) => () => setOpen({ id: p.id, kind })

            const rsvpRows = [
              ['yes', 'Going'],
              ['maybe', 'Maybe'],
              ['no', 'Not going'],
            ]
              .filter(([key]) => (s.rsvpNames[key] || []).length > 0)
              .map(([key, label]) => ({ label, names: s.rsvpNames[key] }))

            const pollRows = Object.entries(s.pollNames || {})
              .filter(([, names]) => names.length > 0)
              .map(([opt, names]) => ({ label: opt, names }))

            return (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium text-slate-800">
                  <Link
                    to={`/post/${p.id}`}
                    className="text-slate-800 transition-colors hover:text-indigo-600 hover:underline"
                  >
                    {p.headline}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  {showAny ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {s.likes > 0 && (
                        <HoldChip
                          tip={`Liked by: ${whoLiked(s.likeNames)}`}
                          label={`❤️ ${s.likes}`}
                          rows={[{ label: 'Liked by', names: s.likeNames }]}
                          emptyText="No visible likes yet"
                          open={isOpen('likes')}
                          onOpen={openKind('likes')}
                          onClose={() => setOpen(null)}
                        />
                      )}
                      {p.has_rsvp && (
                        <HoldChip
                          tip={`RSVP — Going ${s.rsvp.yes} · Maybe ${s.rsvp.maybe} · Not going ${s.rsvp.no}`}
                          label={`RSVP ${rsvpTotal}`}
                          rows={rsvpRows}
                          emptyText="No responses yet"
                          open={isOpen('rsvp')}
                          onOpen={openKind('rsvp')}
                          onClose={() => setOpen(null)}
                        />
                      )}
                      {p.has_poll && (
                        <HoldChip
                          tip={`Poll — ${pollBreakdown || 'no votes yet'}`}
                          label={`Poll ${s.votes}`}
                          rows={pollRows}
                          emptyText="No votes yet"
                          open={isOpen('poll')}
                          onOpen={openKind('poll')}
                          onClose={() => setOpen(null)}
                        />
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className={`px-4 py-3 font-medium ${roleNameClass(p.profiles?.role)}`}>{p.profiles?.full_name || <span className="italic text-slate-400">—</span>}</td>
                <PinCell post={p} onTogglePin={onTogglePin} />
                <RemindCell post={p} onRemind={onRemind} />
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <Link to={`/admin/edit/${p.id}`} className={`${btn} bg-slate-100 text-slate-700 hover:bg-slate-200`}>
                      Edit
                    </Link>
                    <button
                      disabled={busyId === 'post-' + p.id}
                      onClick={() => {
                        if (window.confirm(`Delete "${p.headline}"? This also removes its votes and RSVPs.`))
                          onDelete(p)
                      }}
                      className={`${btn} bg-rose-100 text-rose-700 hover:bg-rose-200`}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
