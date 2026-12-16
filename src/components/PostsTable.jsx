import { Link } from 'react-router-dom'

const btn = 'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50'
const chip = 'inline-flex cursor-help items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600'

const EMPTY_STATS = { likes: 0, likeNames: [], rsvp: { yes: 0, maybe: 0, no: 0 }, votes: 0, poll: {} }

// "Priya, Rahul and 10 more" — keep the hover tooltip short.
function whoLiked(names) {
  if (!names.length) return 'No likes yet'
  if (names.length <= 8) return names.join(', ')
  return `${names.slice(0, 8).join(', ')} and ${names.length - 8} more`
}

// Table of posts with activity counts and edit / delete actions.
// Hover a chip in the Activity column for its breakdown.
export default function PostsTable({ posts, busyId, onDelete }) {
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
            <th className="px-4 py-3">Features</th>
            <th className="px-4 py-3">Activity</th>
            <th className="px-4 py-3">By</th>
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
            return (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium text-slate-800">{p.headline}</td>
                <td className="px-4 py-3 text-slate-500">
                  {[p.has_rsvp && 'RSVP', p.has_poll && 'Poll'].filter(Boolean).join(', ') || '—'}
                </td>
                <td className="px-4 py-3">
                  {showAny ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {s.likes > 0 && (
                        <span className={chip} title={`Liked by: ${whoLiked(s.likeNames)}`}>
                          ❤️ {s.likes}
                        </span>
                      )}
                      {p.has_rsvp && (
                        <span
                          className={chip}
                          title={`RSVP — Going ${s.rsvp.yes} · Maybe ${s.rsvp.maybe} · Not going ${s.rsvp.no}`}
                        >
                          RSVP {rsvpTotal}
                        </span>
                      )}
                      {p.has_poll && (
                        <span className={chip} title={`Poll — ${pollBreakdown || 'no votes yet'}`}>
                          Poll {s.votes}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-500">{p.profiles?.full_name || '—'}</td>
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
