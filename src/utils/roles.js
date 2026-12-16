// Shared role → styling helpers so member names look the same everywhere.
// owner = golden/brown, admin = red, member = default slate.

export function roleNameClass(role) {
  if (role === 'owner') return 'text-amber-700'
  if (role === 'admin') return 'text-red-700'
  return 'text-slate-800'
}

export function roleBadgeClass(role) {
  if (role === 'owner') return 'bg-amber-100 text-amber-800'
  if (role === 'admin') return 'bg-red-100 text-red-700'
  return 'bg-slate-100 text-slate-600'
}

export function isPrivileged(role) {
  return role === 'admin' || role === 'owner'
}