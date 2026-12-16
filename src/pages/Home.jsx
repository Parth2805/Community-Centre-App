import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { CONFIG } from '../lib/config.js'
import Spinner from '../components/Spinner.jsx'
import PostCard from '../components/PostCard.jsx'

export default function Home() {
  const { user, profile, loading } = useAuth()
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState(null)

  const isApproved = !!user && profile?.status === 'approved'

  useEffect(() => {
    if (!isApproved) {
      setPosts(null)
      return
    }
    supabase
      .from('posts')
      .select('*, profiles!posts_created_by_fkey(full_name, role)')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setPosts(data || [])
      })
  }, [isApproved])

  if (loading) return <Spinner />

  // Not signed in (or still resolving) → welcoming hero + CTA.
  if (!isApproved) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="mx-auto mb-6 h-20 w-20 rounded-2xl shadow-sm">
          <img src="/icon.svg" alt="" className="h-full w-full rounded-2xl" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">
          Welcome to {CONFIG.COMMUNITY_NAME}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">{CONFIG.ABOUT}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/login"
            className="rounded-lg bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"
          >
            Log in to see events
          </Link>
          <Link
            to="/signup"
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            Join the community
          </Link>
        </div>
        <p className="mt-6 text-sm text-slate-500">
          Members only · New signups are approved by an admin to keep things friendly and spam-free.
        </p>
      </section>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Latest news & events</h1>
        <p className="text-sm text-slate-500">
          What&apos;s happening at the community centre.
        </p>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {!posts && <Spinner label="Loading posts…" />}

      {posts && posts.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No posts yet. An admin can create the first one from the Admin page.
        </div>
      )}

      <div className="space-y-6">
        {posts?.map((post) => <PostCard key={post.id} post={post} />)}
      </div>
    </div>
  )
}
