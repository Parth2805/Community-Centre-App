import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)

export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (!error) setProfile(data)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const session = data.session
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setProfile(null)
      setLoading(false)
    })
    return () => sub.subscription.unsubscribe()
  }, [fetchProfile])

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error
  }

  const signUp = async (fullName, email, password) => {
    // The full_name is stored in auth metadata and picked up by the DB trigger
    // that creates the profile row (role: member, status: pending).
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    return { error, data }
  }

  const resendConfirmation = async (email) => {
    // Sends a fresh sign-up confirmation link for an existing, unconfirmed
    // account. Returns an error if the email isn't registered (or is already
    // confirmed — in which case the person can simply log in).
    const { error } = await supabase.auth.resend({ type: 'signup', email })
    return error
  }

  const requestPasswordReset = async (email) => {
    // Asks Supabase to email a "choose a new password" link. We pin the link
    // to the domain the member is using (both live domains are on the
    // Supabase redirect allow-list).
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/reset-password',
    })
    return error
  }

  const completePasswordReset = async (newPassword) => {
    // Applies the new password to the short-lived recovery session created by
    // the emailed link, then signs that recovery session out so the member
    // logs in fresh with the new password.
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (!error) await supabase.auth.signOut()
    return error
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  const refreshProfile = useCallback(() => {
    if (user) fetchProfile(user.id)
  }, [user, fetchProfile])

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
        refreshProfile,
        resendConfirmation,
        requestPasswordReset,
        completePasswordReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
