import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Signup() {
  const { signUp, resendConfirmation } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  // null | { busy: true } | { ok: true } | { message }
  const [resend, setResend] = useState(null)

  async function handleResend() {
    setResend({ busy: true })
    const err = await resendConfirmation(email.trim())
    setResend(err ? { message: err.message } : { ok: true })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error, data } = await signUp(fullName, email, password)
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    // If email confirmation is disabled, Supabase returns a session here and the
    // person is already signed in — send them straight to the pending page,
    // which auto-admits them the moment an admin approves.
    if (data?.session) {
      navigate('/', { replace: true })
      return
    }
    // Remember the email for a one-click resend from the login page if the
    // confirmation link expires or has already been used.
    localStorage.setItem('auth_pending_email', email.trim())
    setDone(true)
  }

  if (done) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl">
          ✅
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">You&apos;re on the list!</h1>
        <p className="mt-3 text-sm text-slate-600">
          We&apos;ve sent a confirmation link to <strong>{email}</strong>. Click it to confirm,
          then log in — your account will be <strong>pending approval</strong> until an admin
          gives it the OK.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Heads up: each link works <strong>once</strong> and lasts about an hour, so use the
          newest email. If a link ever fails, the login page has a one-click resend.
        </p>
        {resend?.ok && (
          <p className="mt-3 text-sm font-medium text-green-700">📬 New link sent — check your inbox!</p>
        )}
        {resend?.message && <p className="mt-3 text-xs text-red-600">{resend.message}</p>}
        <div className="mt-6 flex flex-col items-center gap-2">
          <Link
            to="/login"
            className="inline-block rounded-lg bg-orange-600 px-5 py-2.5 font-semibold text-white hover:bg-orange-700"
          >
            Go to login
          </Link>
          <button
            type="button"
            onClick={handleResend}
            disabled={resend?.busy}
            className="text-xs font-semibold text-orange-700 hover:underline disabled:opacity-60"
          >
            {resend?.busy ? 'Sending…' : "Didn't get an email? Send it again"}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Join the community</h1>
      <p className="mt-1 text-sm text-slate-500">
        Sign up with your email. An admin approves new members to keep it friendly and spam-free.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="name">
            Full name
          </label>
          <input
            id="name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="Your name"
          />
        </div>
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
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="At least 8 characters"
          />
        </div>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already a member?{' '}
        <Link to="/login" className="font-semibold text-orange-700 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  )
}
