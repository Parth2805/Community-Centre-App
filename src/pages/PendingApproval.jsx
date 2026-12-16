import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// How often to re-check the account status (in ms) while waiting for approval.
const POLL_MS = 6000

export default function PendingApproval() {
  const { profile, signOut, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const isApproved = profile?.status === 'approved'

  // Keep re-checking the account status until an admin approves it.
  useEffect(() => {
    if (isApproved) return
    const id = setInterval(() => refreshProfile(), POLL_MS)
    return () => clearInterval(id)
  }, [isApproved, refreshProfile])

  // The moment the account is approved, take them in — no manual refresh needed.
  useEffect(() => {
    if (isApproved) navigate('/', { replace: true })
  }, [isApproved, navigate])

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      {isApproved ? (
        <>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl">
            ✅
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">You're approved!</h1>
          <p className="mt-3 text-sm text-slate-600">Taking you to the community…</p>
        </>
      ) : (
        <>
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-2xl">
            ⏳
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Your account is awaiting approval
          </h1>
          <p className="mt-3 text-sm text-slate-600">
            Thanks for joining! An admin still needs to approve your account before you can see
            posts and events.
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-orange-500" />
            Checking automatically — you&apos;ll be in as soon as an admin approves
          </p>
          <div className="mt-8">
            <button
              onClick={() => signOut()}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
          <p className="mt-4 text-sm text-slate-500">
            Thinking you should already be approved? Contact the office and{' '}
            <Link to="/login" className="text-orange-700 hover:underline">
              log in again
            </Link>
            .
          </p>
        </>
      )}
    </div>
  )
}
