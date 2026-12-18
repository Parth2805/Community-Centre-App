import { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { CONFIG } from './lib/config.js'
import { useAuth } from './context/AuthContext.jsx'
import { subscribeToPush, unsubscribeFromPush } from './lib/push.js'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import { RequireAuth, RequireAdmin } from './components/guards.jsx'
import AuthRedirectHandler from './components/AuthRedirectHandler.jsx'
import InstallPrompt from './components/InstallPrompt.jsx'
import Home from './pages/Home.jsx'
import Events from './pages/Events.jsx'
import About from './pages/About.jsx'
import PostDetail from './pages/PostDetail.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import PendingApproval from './pages/PendingApproval.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import NewPost from './pages/NewPost.jsx'
import EditPost from './pages/EditPost.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  // Keep the browser tab title in sync with the configured community name.
  useEffect(() => {
    document.title = CONFIG.COMMUNITY_NAME
  }, [])

  // Web Push: silently subscribe signed-in approved members so they get a
  // notification whenever an admin publishes a new post. If the member
  // revokes permission, clean up their saved subscriptions — once per
  // browser (localStorage flag) so the denied branch doesn't hit the DB
  // on every visit.
  const { user, profile, loading } = useAuth()
  useEffect(() => {
    if (loading || !user) return
    if (typeof Notification === 'undefined') return
    if (Notification.permission === 'denied') {
      if (localStorage.getItem('push_cleanup_done') !== user.id) {
        localStorage.setItem('push_cleanup_done', user.id)
        unsubscribeFromPush(user.id).catch(() => {})
      }
      return
    }
    if (profile?.status !== 'approved') return
    subscribeToPush(user.id).catch(() => {})
  }, [user, profile?.status, loading])

  return (
    <div className="page-bg min-h-screen flex flex-col text-slate-900">
      {/* Signature gradient band along the very top edge (approved design). */}
      <div className="strip h-1.5" aria-hidden="true" />
      {/* Catches the fragment Supabase leaves after an email-confirm redirect
          (dead link → /login notice, good link → session + /pending). */}
      <AuthRedirectHandler />
      {/* "Install the app" banner (Android one-tap / iOS Share-sheet hint). */}
      <InstallPrompt />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/about" element={<About />} />
          <Route path="/post/:id" element={<PostDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/pending" element={<PendingApproval />} />

          <Route element={<RequireAuth />}>
            <Route element={<RequireAdmin />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/new" element={<NewPost />} />
              <Route path="/admin/edit/:id" element={<EditPost />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
