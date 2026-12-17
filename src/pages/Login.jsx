import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Friendly explanations for the dead-link codes Supabase can bounce back with.
const NOTICES = {
  otp_expired:
    'That email confirmation link expired or has already been used. Each link only works once and lasts about an hour — no worries, send a fresh one from right here.',
  access_denied:
    'That email link could not be verified. Send yourself a fresh confirmation email from right here.',
  auth_error: 'That email link could not be verified. Send yourself a fresh confirmation email from right here.',
}

export default function Login() {
  const { signIn, resendConfirmation } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const notice = searchParams.get('notice')

  // Prefill the email someone just signed up with (saved by the Signup page)
  // so a one-click resend works without re-typing it.
  const [email, setEmail] = useState(() => localStorage.getItem('auth_pending_email') || '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  // null | { busy: true } | { ok: true, email } | { message }
  const [resend, setResend] = useState(null)

  const from = location.state?.from || '/'

  async function handleResend(e) {
    e.preventDefault()
    if (!email.trim()) {
      setResend({ message: 'Type your email above first and we\u2019ll send a fresh confirmation link.' })
      return
    }
    setResend({ busy: true })
    const err = await resendConfirmation(email.trim())
    setResend(err ? { message: err.message } : { ok: true, email: email.trim() })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const err = await signIn(email, password)
    setBusy(false)
    if (err) {
      setError(err.message)
      return
    }
    navigate(from, { replace: true })
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">Log in to your community account.</p>

      {notice === 'password_updated' && (
        <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
          <p className="font-semibold">✅ Password updated!</p>
          <p className="mt-1">Log in below with your new password.</p>
        </div>
      )}

      {notice && notice !== 'password_updated' && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">
            ⚠️ {NOTICES[notice] || NOTICES.auth_error}
          </p>
          {resend?.ok ? (
            <p className="mt-2 font-medium text-green-700">
              📬 Sent! Check the inbox for <strong>{resend.email}</strong> (and the spam
              folder, just in case).
            </p>
          ) : (
            <form onSubmit={handleResend} className="mt-2">
              <button
                type="submit"
                disabled={resend?.busy}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {resend?.busy ? 'Sending…' : 'Send a new confirmation email'}
              </button>
            </form>
          )}
          {resend?.message && <p className="mt-2 text-xs">{resend.message}</p>}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="••••••••"
          />
          <div className="mt-1.5 text-right">
            <Link to="/forgot-password" className="text-xs font-semibold text-orange-700 hover:underline">
              Forgot your password?
            </Link>
          </div>
        </div>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        New here?{' '}
        <Link to="/signup" className="font-semibold text-orange-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}
