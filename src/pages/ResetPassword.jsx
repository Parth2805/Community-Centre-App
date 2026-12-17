import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function ResetPassword() {
  const { completePasswordReset } = useAuth()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  // True only when this page was reached via a fresh, unused reset email link.
  const [canReset, setCanReset] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // The emailed link drops a one-time recovery token in the URL hash;
    // Supabase turns that into a short-lived session. Both must be present
    // before we let anyone change a password.
    supabase.auth.getSession().then(({ data }) => {
      const params = new URLSearchParams(window.location.hash.slice(1))
      setCanReset(!!(data.session && params.get('type') === 'recovery'))
      setReady(true)
    })
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    setError(null)
    const err = await completePasswordReset(password)
    setBusy(false)
    if (err) {
      setError(err.message)
      return
    }
    navigate('/login?notice=password_updated', { replace: true })
  }

  if (!ready) return null

  if (!canReset) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-2xl">
          ⌛
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          That link has expired
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Reset links work <strong>once</strong> and last about an hour. No problem — request a
          fresh one and it will be in your inbox shortly.
        </p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <Link
            to="/forgot-password"
            className="inline-block rounded-lg bg-orange-600 px-5 py-2.5 font-semibold text-white hover:bg-orange-700"
          >
            Send a new reset link
          </Link>
          <Link to="/login" className="text-xs font-semibold text-orange-700 hover:underline">
            Back to login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Choose a new password</h1>
      <p className="mt-1 text-sm text-slate-500">
        You&apos;re almost done — pick a new password for your account.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="password">
            New password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="At least 8 characters"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="confirm">
            Confirm new password
          </label>
          <input
            id="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="Same password again"
          />
        </div>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {busy ? 'Updating…' : 'Update password'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Use the newest email if you&apos;ve requested more than one link.
      </p>
    </div>
  )
}
