import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'

// Parse the fragment Supabase Auth leaves behind after the email-confirm
// redirect, e.g.
//   #error=access_denied&error_code=otp_expired&error_description=...
//   #access_token=...&refresh_token=...&token_type=bearer&type=signup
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

// Explicitly consume the session params Supabase left in the URL. We do this
// ourselves (instead of relying solely on detectSessionInUrl timing) so the
// session is guaranteed to be established BEFORE the fragment is stripped.
// Returns true when the fragment carried no session or the session was set.
async function consumeSession(params) {
  if (params.access_token && params.refresh_token) {
    try {
      const { error } = await supabase.auth.setSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      })
      if (error) console.warn('AuthRedirectHandler: setSession failed —', error.message)
      return !error
    } catch (error) {
      console.warn('AuthRedirectHandler: setSession threw —', error)
      return false
    }
  }
  if (params.code) {
    try {
      await supabase.auth.exchangeCodeForSession(params.code)
      return true
    } catch (error) {
      console.warn('AuthRedirectHandler: code exchange failed —', error)
      return false
    }
  }
  return true // nothing to consume
}

// Makes sure a user who lands back from an email-confirmation link never sees
// a raw "#error=..." (or "#access_token=...") URL:
//
//  * Dead link (otp_expired / access_denied / …) → the URL is cleaned and the
//    user is taken to /login with a friendly notice and a one-click
//    "send a new confirmation email" button.
//  * Good link → we restore the session from the fragment ourselves, clean the
//    URL, and route fresh (pending) accounts to /pending.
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
    ;(async () => {
      // 1. Restore the session first (no-op for the error case).
      let sessionOk = true
      if (!params.error && !params.error_code) {
        sessionOk = await consumeSession(params)
      }
      // 2. Only now is the fragment safe to strip.
      cleanHash()
      // 3. Route.
      if (params.error || params.error_code || !sessionOk) {
        const code = params.error_code || 'auth_error'
        navigate(`/login?notice=${encodeURIComponent(code)}`, { replace: true })
      } else {
        successRef.current = true
      }
    })()
  }, [navigate])

  // Also cover re-clicking a link in the same tab mid-session.
  useEffect(() => {
    const onHash = () => {
      const params = parseHash()
      if (!params) return
      ;(async () => {
        let sessionOk = true
        if (!params.error && !params.error_code) {
          sessionOk = await consumeSession(params)
        }
        cleanHash()
        if (params.error || params.error_code || !sessionOk) {
          const code = params.error_code || 'auth_error'
          navigate(`/login?notice=${encodeURIComponent(code)}`, { replace: true })
        } else {
          successRef.current = true
        }
      })()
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