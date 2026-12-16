import { roleNameClass, roleBadgeClass } from '../utils/roles.js'

const btn = 'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50'

const statusBadge = {
  approved: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  banned: 'bg-rose-100 text-rose-700',
}

// Per-section theming: each group (Owner / Admins / Members) renders as its
// own card with a colored header band so the groups read as separate tables.
const sectionTheme = {
  Owner: { band: 'border-amber-200 bg-amber-50 text-amber-800' },
  Admins: { band: 'border-red-200 bg-red-50 text-red-700' },
  Members: { band: 'border-slate-200 bg-slate-50 text-slate-600' },
}

// Community members grouped Owner → Admins → Members, with approve / ban /
// admin actions. The owner row is protected.
export default function MembersTable({ members, currentUserId, busyId, onUpdate }) {
  const byName = (a, b) => (a.full_name || '').localeCompare(b.full_name || '')
  const sections = [
    { title: 'Owner', rows: members.filter((m) => m.role === 'owner') },
    { title: 'Admins', rows: members.filter((m) => m.role === 'admin') },
    { title: 'Members', rows: members.filter((m) => m.role !== 'owner' && m.role !== 'admin') },
  ]
    .map((s) => ({ ...s, rows: [...s.rows].sort(byName) }))
    .filter((s) => s.rows.length > 0)

  return (
    <div className="flex flex-col gap-5">
      {sections.map((section) => (
        <MemberTableCard
          key={section.title}
          section={section}
          currentUserId={currentUserId}
          busyId={busyId}
          onUpdate={onUpdate}
        />
      ))}
    </div>
  )
}

function MemberTableCard({ section, currentUserId, busyId, onUpdate }) {
  const theme = sectionTheme[section.title] || sectionTheme.Members
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className={`flex items-center justify-between gap-2 border-b px-4 py-2.5 ${theme.band}`}>
        <h3 className="text-base font-bold tracking-tight">{section.title}</h3>
        <span className="text-xs font-semibold">
          {section.rows.length} {section.rows.length === 1 ? 'member' : 'members'}
        </span>
      </div>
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
          {section.rows.map((m) => {
          const self = m.id === currentUserId
          const isOwner = m.role === 'owner'
          return (
            <tr key={m.id}>
              <td className={`px-4 py-3 font-semibold ${roleNameClass(m.role)}`}>
                {m.full_name} {self && <span className="text-xs font-normal text-slate-400">(you)</span>}
              </td>
              <td className="px-4 py-3 text-slate-500">{m.email}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge[m.status] || 'bg-slate-100 text-slate-600'}`}>
                  {m.status}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${roleBadgeClass(m.role)}`}>
                  {m.role}
                </span>
              </td>
              <td className="px-4 py-3">
                {isOwner ? (
                  <span className="text-xs text-slate-400">Protected role</span>
                ) : (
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
                )}
              </td>
            </tr>
          )
        })}
        </tbody>
      </table>
    </div>
  )
}
