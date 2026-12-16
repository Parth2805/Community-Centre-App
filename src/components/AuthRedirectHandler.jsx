import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Parse the fragment Supabase Auth leaves behind after the email-confirm
// redirect, e.g.
//   #error=access_denied&error_code=otp_expired&error_description=...
//   #access_token=...&refresh_token=...&type=email
//   #code=...
function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  if (!raw) return null
  try {
    return Object.fromEntries(new URLSearchParams(raw).entries())
  } catch {
    return null
  }
}

function cleanHash() {
  history.replaceState(null, '', window.location.pathname + window.location.search)
}

// Makes sure a user who lands back from an email-confirmation link never sees
// a raw "#error=..." (or "#access_token=...") URL:
//
//  * Dead link (otp_expired / access_denied / …) → the URL is cleaned and the
//    user is taken to /login with a friendly notice and a one-click
//    "send a new confirmation email" button.
//  * Good link → goTrue (detectSessionInUrl) has already started restoring the
//    session when the client was created, so once it lands we route fresh
//    (pending) accounts to /pending, their home until an admin approves them.
export default function AuthRedirectHandler() {
  const { user, profile, loading } = useAuth()
  const navigate = useNavigate()
  const handledRef = useRef(false)
  const successRef = useRef(false)

  // Run once on load — this is the email-link case.
  useEffect(() => {
    if (handledRef.current) return
    const params = parseHash()
    if (!params) return
    handledRef.current = true

    // The Supabase client consumed this hash at init, so it is safe to strip.
    cleanHash()

    if (params.error || params.error_code) {
      const code = params.error_code || 'auth_error'
      navigate(`/login?notice=${encodeURIComponent(code)}`, { replace: true })
    } else {
      successRef.current = true
    }
  }, [navigate])

  // Also cover re-clicking a dead link in the same tab mid-session.
  useEffect(() => {
    const onHash = () => {
      const params = parseHash()
      if (!params) return
      cleanHash()
      if (params.error || params.error_code) {
        const code = params.error_code || 'auth_error'
        navigate(`/login?notice=${encodeURIComponent(code)}`, { replace: true })
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [navigate])

  // After a successful confirmation, land a fresh (pending) account on /pending.
  useEffect(() => {
    if (!successRef.current) return
    if (loading || !user || profile === null) return
    successRef.current = false
    if (profile.status === 'pending' && window.location.pathname !== '/pending') {
      navigate('/pending', { replace: true })
    }
  }, [user, profile, loading, navigate])

  return null
}