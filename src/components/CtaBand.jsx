import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Terracotta "Join us at the next event" band shown at the bottom of Home and
// About (part of the approved Full-pages design).
export default function CtaBand() {
  const { user, profile } = useAuth()
  const isApproved = !!user && profile?.status === 'approved'

  return (
    <section className="bg-terracotta relative overflow-hidden">
      <div className="bg-pattern-light absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-10 text-center">
        <span className="select-none text-3xl text-white/60" aria-hidden="true">
          ॐ
        </span>
        <p className="mt-2 text-xl font-bold text-white">Join us at the next event</p>
        {isApproved ? (
          <p className="mt-3 text-sm text-orange-100">See you there 🙏</p>
        ) : (
          <Link
            to="/signup"
            className="mt-4 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-orange-700 shadow-sm hover:bg-orange-50"
          >
            Create a member account
          </Link>
        )}
      </div>
    </section>
  )
}