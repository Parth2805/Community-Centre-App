import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { CONFIG } from '../lib/config.js'
import { formatDateTime } from '../utils/format.js'
import { roleNameClass } from '../utils/roles.js'
import Spinner from '../components/Spinner.jsx'
import LikeButton from '../components/LikeButton.jsx'
import ShareButton from '../components/ShareButton.jsx'
import RsvpWidget from '../components/RsvpWidget.jsx'
import PollWidget from '../components/PollWidget.jsx'

// Public single-post page — anyone can open a shared link here.
// Members get the interactive like/RSVP/poll; non-members get a join prompt.
export default function PostDetail() {
  const { id } = useParams()
  const { profile, loading } = useAuth()
  const [post, setPost] = useState(null)
  const [error, setError] = useState(null)
  const [notFound, setNotFound] = useState(false)

  const isMember = !loading && profile?.status === 'approved'

  useEffect(() => {
    supabase
      .from('posts')
      .select('*, profiles!posts_created_by_fkey(full_name, role)')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else if (!data) setNotFound(true)
        else setPost(data)
      })
  }, [id])

  if (loading) return <Spinner />

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-slate-600">{error}</p>
        <Link to="/" className="mt-4 inline-block font-medium text-orange-600 hover:underline">
          ← Back to home
        </Link>
      </div>
    )
  }

  if (notFound || !post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-900">This post isn't available.</p>
        <p className="mt-2 text-slate-600">It may have been removed, or the link is incorrect.</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-lg bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700"
        >
          ← Back to home
        </Link>
      </div>
    )
  }

  const byline = post.profiles?.full_name

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        to="/"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700"
      >
        ← Back to home
      </Link>

      <article className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {post.image_url && (
          <img
            src={post.image_url}
            alt=""
            className="w-full h-auto max-h-[75vh] object-contain bg-slate-900/5"
            loading="eager"
          />
        )}

        <div className="p-5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{post.headline}</h1>

          {(post.event_date || post.location) && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
              {post.event_date && (
                <span className="inline-flex items-center gap-1">
                  📅 {formatDateTime(post.event_date)}
                </span>
              )}
              {post.location && (
                <span className="inline-flex items-center gap-1">📍 {post.location}</span>
              )}
            </div>
          )}

          <p className="mt-3 whitespace-pre-line text-slate-700">{post.description}</p>

          {isMember ? (
            <div className="mt-4 space-y-4">
              {post.has_rsvp && <RsvpWidget post={post} />}
              {post.has_poll && <PollWidget post={post} />}
              {!post.has_rsvp && !post.has_poll && <LikeButton post={post} />}
            </div>
          ) : (
            <div className="mt-4">
              <JoinPanel
                headline={
                  post.has_poll
                    ? 'This post has a poll — join to vote.'
                    : post.has_rsvp
                    ? 'RSVP is open for this event — join to respond.'
                    : 'Join the community to like this post.'
                }
                options={post.has_poll ? post.poll_options : null}
              />
            </div>
          )}

          <div className="mt-4 flex items-center gap-2">
            <ShareButton post={post} />
          </div>

          <p className="mt-4 text-xs text-slate-400">
            {byline ? (
              <>
                Posted by{' '}
                <span className={`font-semibold ${roleNameClass(post.profiles?.role)}`}>{byline}</span>
                {' · '}
              </>
            ) : (
              ''
            )}
            {new Date(post.created_at).toLocaleDateString('en-CA', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </p>
        </div>
      </article>
    </div>
  )
}

function JoinPanel({ headline, options = null }) {
  return (
    <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
      <p className="text-sm font-medium text-orange-900">{headline}</p>
      {options && options.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-orange-900/80">
          {options.map((opt, i) => (
            <li key={i}>• {opt}</li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          to="/signup"
          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          Join {CONFIG.COMMUNITY_NAME}
        </Link>
        <Link
          to="/login"
          className="rounded-lg border border-orange-300 bg-white px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50"
        >
          Log in
        </Link>
      </div>
    </div>
  )
}