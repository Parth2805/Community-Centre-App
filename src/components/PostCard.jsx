import { formatDateTime } from '../utils/format.js'
import { roleNameClass } from '../utils/roles.js'
import PollWidget from './PollWidget.jsx'
import RsvpWidget from './RsvpWidget.jsx'
import LikeButton from './LikeButton.jsx'
import ShareButton from './ShareButton.jsx'

export default function PostCard({ post }) {
  const byline = post.profiles?.full_name
  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {post.image_url && (
        <img
          src={post.image_url}
          alt=""
          className="h-64 w-full object-cover"
          loading="lazy"
        />
      )}
      <div className="p-5">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{post.headline}</h2>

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

        {post.has_rsvp && <RsvpWidget post={post} />}
        {post.has_poll && <PollWidget post={post} />}
        <div className="mt-4 flex items-center gap-2">
          {!post.has_rsvp && !post.has_poll && <LikeButton post={post} />}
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
  )
}
