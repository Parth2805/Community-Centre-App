import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { CONFIG } from '../lib/config.js'

const linkBase =
  'px-3 py-2 rounded-lg text-sm font-medium transition-colors'

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const isAdmin = profile?.role === 'admin'

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="h-8 w-8 rounded-lg" />
          <span className="text-base font-semibold tracking-tight text-slate-900">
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
            <button
              onClick={handleSignOut}
              className="ml-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Sign out
            </button>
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
