const btn = 'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50'

const statusBadge = {
  approved: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  banned: 'bg-rose-100 text-rose-700',
}

// Table of community members with approve / ban / admin actions.
export default function MembersTable({ members, currentUserId, busyId, onUpdate }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {members.map((m) => {
            const self = m.id === currentUserId
            return (
              <tr key={m.id}>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {m.full_name} {self && <span className="text-xs text-slate-400">(you)</span>}
                </td>
                <td className="px-4 py-3 text-slate-500">{m.email}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge[m.status] || 'bg-slate-100 text-slate-600'}`}>
                    {m.status}
                  </span>
                </td>
                <td className="px-4 py-3 capitalize text-slate-600">{m.role}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    {!self && (
                      <>
                        {m.status !== 'approved' && (
                          <button
                            disabled={busyId === m.id}
                            onClick={() => onUpdate(m, { status: 'approved' })}
                            className={`${btn} bg-green-600 text-white hover:bg-green-700`}
                          >
                            Approve
                          </button>
                        )}
                        {m.role !== 'admin' ? (
                          <button
                            disabled={busyId === m.id}
                            onClick={() => onUpdate(m, { role: 'admin', status: 'approved' })}
                            className={`${btn} bg-orange-100 text-orange-700 hover:bg-orange-200`}
                          >
                            Make admin
                          </button>
                        ) : (
                          <button
                            disabled={busyId === m.id}
                            onClick={() => onUpdate(m, { role: 'member' })}
                            className={`${btn} bg-slate-100 text-slate-700 hover:bg-slate-200`}
                          >
                            Demote
                          </button>
                        )}
                        {m.status !== 'banned' && (
                          <button
                            disabled={busyId === m.id}
                            onClick={() => {
                              if (window.confirm(`Ban ${m.full_name}? They won't be able to access the site.`))
                                onUpdate(m, { status: 'banned' })
                            }}
                            className={`${btn} bg-rose-100 text-rose-700 hover:bg-rose-200`}
                          >
                            Ban
                          </button>
                        )}
                      </>
                    )}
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
