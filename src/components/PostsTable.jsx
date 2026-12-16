import { Link } from 'react-router-dom'

const btn = 'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50'

// Table of posts with edit / delete actions.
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
            <th className="px-4 py-3">By</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {posts.map((p) => (
            <tr key={p.id}>
              <td className="px-4 py-3 font-medium text-slate-800">{p.headline}</td>
              <td className="px-4 py-3 text-slate-500">
                {[p.has_rsvp && 'RSVP', p.has_poll && 'Poll'].filter(Boolean).join(', ') || '—'}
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
          ))}
        </tbody>
      </table>
    </div>
  )
}
