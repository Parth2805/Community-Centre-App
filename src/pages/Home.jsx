import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { CONFIG } from '../lib/config.js'
import Spinner from '../components/Spinner.jsx'
import PostCard from '../components/PostCard.jsx'
import CtaBand from '../components/CtaBand.jsx'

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
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setPosts(data || [])
      })
  }, [isApproved])

  if (loading) return <Spinner />

  // Not signed in (or still resolving) → welcoming hero card (approved design).
  if (!isApproved) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <div className="relative mx-auto max-w-xl rounded-2xl border border-orange-100 bg-white p-8 shadow-sm">
          <span
            className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 select-none text-[170px] leading-none text-orange-800 opacity-[0.04]"
            aria-hidden="true"
          >
            ॐ
          </span>
          <div className="relative">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-orange-200 bg-orange-50 shadow-sm">
              <img src="/icon.svg" alt="" className="h-11 w-11 rounded-xl" />
            </div>
            <h1 className="mt-4 text-center text-3xl font-bold tracking-tight text-slate-900">
              Welcome to {CONFIG.COMMUNITY_NAME}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-center text-base text-slate-600">
              {CONFIG.ABOUT}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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
            <p className="mt-5 text-center text-sm text-slate-500">
              Members only · New signups are approved by an admin to keep things friendly and spam-free.
            </p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <>
      <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 text-center">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
          ॐ · Community events
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Latest news &amp; events
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          What&apos;s happening at the community centre.
        </p>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {!posts && <Spinner label="Loading posts…" />}

      {posts && posts.length === 0 && (
        <div className="rounded-2xl border border-dashed border-orange-200 bg-white p-10 text-center">
          <span
            className="block select-none text-7xl leading-none text-orange-800 opacity-10"
            aria-hidden="true"
          >
            ॐ
          </span>
          <p className="mt-3 font-semibold text-slate-800">No events yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Check back soon — an admin can create the first one from the Admin page.
          </p>
        </div>
      )}

      <div className="space-y-6">
        {posts?.map((post) => <PostCard key={post.id} post={post} />)}
      </div>
      </div>
      <CtaBand />
    </>
  )
}
