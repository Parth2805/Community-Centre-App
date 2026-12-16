import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { getApprovalSetting, setApprovalSetting } from '../lib/settings.js'

// Global on/off switch: when ON, new signups wait in "pending" until an
// admin approves them; when OFF, they're approved instantly. Only affects
// new signups — members already pending stay pending.
export default function ApprovalToggle() {
  const { user } = useAuth()
  const [enabled, setEnabled] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    getApprovalSetting()
      .then(setEnabled)
      .catch((e) => setError(e.message))
  }, [])

  async function toggle(next) {
    if (enabled === null) return
    setBusy(true)
    setError(null)
    try {
      setEnabled(await setApprovalSetting(next, user?.id))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">New-member approval</h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            {enabled
              ? 'On — new signups wait as "pending" until an admin approves them.'
              : enabled === false
                ? 'Off — new signups are approved automatically and can join right away.'
                : 'Loading…'}
          </p>
          <p className="mt-2 max-w-md text-xs text-slate-400">
            Only affects <span className="font-medium">new</span> signups. Members already
            pending stay pending until you approve them below.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled === true}
          aria-label="Require approval for new signups"
          disabled={busy || enabled === null}
          onClick={() => toggle(!enabled)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
            enabled ? 'bg-orange-600' : 'bg-slate-300'
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
              enabled ? 'left-[1.375rem]' : 'left-0.5'
            }`}
          />
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  )
}
