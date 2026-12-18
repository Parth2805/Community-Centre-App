import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { isPrivileged, roleNameClass } from '../utils/roles.js'
import { CONFIG } from '../lib/config.js'

const linkBase =
  'px-3 py-2 rounded-lg text-sm font-medium transition-colors'

// Profile button (name + email) with a small dropdown that currently
// offers Log out. Closes on outside click or Escape.
function ProfileMenu({ user, profile, onSignOut }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const name = profile?.full_name || user?.email || 'Member'
  const email = user?.email || profile?.email

  return (
    <div className="relative ml-1" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-left transition-colors hover:bg-slate-100"
      >
        <span className="flex min-w-0 flex-col">
          <span className={`max-w-[140px] truncate text-sm font-semibold ${roleNameClass(profile?.role)}`}>
            {name}
          </span>
          {email && (
            <span className="max-w-[140px] truncate text-xs text-slate-500">
              {email}
            </span>
          )}
        </span>
        <svg
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
        >
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
            className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  )
}

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const isAdmin = isPrivileged(profile?.role)

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="h-9 w-9 rounded-lg" />
          <span className="text-lg font-bold tracking-tight text-slate-900">
            {CONFIG.COMMUNITY_NAME}
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${linkBase} ${isActive ? 'bg-orange-50 text-orange-700' : 'text-slate-600 hover:bg-slate-100'}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/events"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? 'bg-orange-50 text-orange-700' : 'text-slate-600 hover:bg-slate-100'}`
            }
          >
            Events
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? 'bg-orange-50 text-orange-700' : 'text-slate-600 hover:bg-slate-100'}`
            }
          >
            About
          </NavLink>

          {isAdmin && (
            <>
              <NavLink
                to="/admin"
                end
                className={({ isActive }) =>
                  `${linkBase} ${isActive ? 'bg-orange-50 text-orange-700' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                Admin
              </NavLink>
              <Link
                to="/admin/new"
                className="ml-1 rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-700"
              >
                + New Post
              </Link>
            </>
          )}

          {user ? (
            <ProfileMenu user={user} profile={profile} onSignOut={handleSignOut} />
          ) : (
            <div className="ml-1 flex items-center gap-1">
              <Link to="/login" className={`${linkBase} text-slate-600 hover:bg-slate-100`}>
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
