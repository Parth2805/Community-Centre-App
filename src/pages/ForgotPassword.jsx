import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const err = await requestPasswordReset(email.trim())
    setBusy(false)
    if (err) {
      setError(err.message)
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl">
          📬
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Check your inbox</h1>
        <p className="mt-3 text-sm text-slate-600">
          If an account exists for <strong>{email}</strong>, a password-reset link is on its
          way. Open it to choose a new password.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Heads up: each link works <strong>once</strong> and lasts about an hour, so use the
          newest email. Nothing after a couple of minutes? Check the spam folder.
        </p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <Link
            to="/login"
            className="inline-block rounded-lg bg-orange-600 px-5 py-2.5 font-semibold text-white hover:bg-orange-700"
          >
            Back to login
          </Link>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-xs font-semibold text-orange-700 hover:underline"
          >
            Didn&apos;t get an email? Send it again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reset your password</h1>
      <p className="mt-1 text-sm text-slate-500">
        Enter the email on your account and we&apos;ll send you a link to choose a new password.
      </p>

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

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {busy ? 'Sending…' : 'Send reset link'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Remembered it after all?{' '}
        <Link to="/login" className="font-semibold text-orange-700 hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  )
}
