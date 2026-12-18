import { Link } from 'react-router-dom'
import { formatDateTime } from '../utils/format.js'
import { roleNameClass } from '../utils/roles.js'
import PollWidget from './PollWidget.jsx'
import RsvpWidget from './RsvpWidget.jsx'
import LikeButton from './LikeButton.jsx'
import ShareButton from './ShareButton.jsx'

// The card is tappable: image, headline and body all open the full post page.
// Interactive widgets (RSVP/poll/like/share) stay plain buttons below the link
// so they keep working right here in the feed (buttons can't live in an anchor).
export default function PostCard({ post }) {
  const byline = post.profiles?.full_name
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:border-orange-300 hover:shadow-md">
      <Link
        to={`/post/${post.id}`}
        aria-label={`Open post: ${post.headline}`}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
      >
        {post.image_url && (
          <img
            src={post.image_url}
            alt=""
            className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        )}
        <div className="p-5 pb-3">
          <div className="flex items-start gap-2">
            {post.is_pinned && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-700"
                title="Pinned to the top of the feed"
              >
                📌 Pinned
              </span>
            )}
            <h2 className="flex-1 text-xl font-semibold tracking-tight text-slate-900 transition-colors group-hover:text-orange-700">
              {post.headline}
            </h2>
          </div>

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
        </div>
      </Link>

      <div className="px-5 pb-5">
        {post.has_rsvp && <RsvpWidget post={post} />}
        {post.has_poll && <PollWidget post={post} />}
        <div className="mt-4 flex items-center gap-2">
          {!post.has_rsvp && !post.has_poll && <LikeButton post={post} />}
          <ShareButton post={post} />
          <Link
            to={`/post/${post.id}`}
            className="ml-auto text-sm font-medium text-orange-600 hover:underline"
          >
            Read more →
          </Link>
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
