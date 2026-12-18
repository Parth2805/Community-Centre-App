import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { CONFIG } from '../lib/config.js'
import Spinner from '../components/Spinner.jsx'
import { isPast } from '../utils/format.js'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Local-calendar-day key, e.g. "2026-11-14" — stable across timezones.
function dayKey(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export default function Events() {
  const { user, profile, loading } = useAuth()
  const isApproved = !!user && profile?.status === 'approved'

  const now = new Date()
  // Which month the grid shows (defaults to the current one).
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState(null)

  const monthStart = useMemo(() => new Date(cursor.y, cursor.m, 1), [cursor])
  const monthEnd = useMemo(() => new Date(cursor.y, cursor.m + 1, 1), [cursor])
  const monthLabel = monthStart.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })

  // Posts in the visible month, grouped by local calendar day.
  const byDay = useMemo(() => {
    const map = {}
    for (const p of posts || []) {
      const d = new Date(p.event_date)
      if (d < monthStart || d >= monthEnd) continue
      const k = dayKey(d)
      if (!map[k]) map[k] = []
      map[k].push(p)
    }
    return map
  }, [posts, monthStart, monthEnd])

  useEffect(() => {
    if (!isApproved) {
      setPosts(null)
      return
    }
    setPosts(null)
    setError(null)
    supabase
      .from('posts')
      .select('id, headline, event_date, location')
      .gte('event_date', monthStart.toISOString())
      .lt('event_date', monthEnd.toISOString())
      .order('event_date')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setPosts(data || [])
      })
  }, [isApproved, monthStart, monthEnd])

  function shiftMonth(delta) {
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })
  }

  if (loading) return <Spinner />

  // Not signed in / not approved → prompt to log in, same as the Home feed.
  if (!isApproved) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-2xl border border-orange-100 bg-white p-8 text-center shadow-sm">
          <span className="block select-none text-6xl leading-none text-orange-800 opacity-10" aria-hidden="true">
            ॐ
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            Events at {CONFIG.COMMUNITY_NAME}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Log in to see the events calendar and join the RSVPs.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Link to="/login" className="rounded-lg bg-orange-600 px-5 py-2.5 font-semibold text-white hover:bg-orange-700">
              Log in
            </Link>
            <Link to="/signup" className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50">
              Join the community
            </Link>
          </div>
        </div>
      </section>
    )
  }

  // Grid cells: leading blanks + days in month.
  const leadingBlanks = monthStart.getDay()
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate()
  const todayKey = dayKey(now)
  const cells = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  // This month's events in chronological order for the list below the grid.
  const monthEvents = (posts || []).filter((p) => {
    const d = new Date(p.event_date)
    return d >= monthStart && d < monthEnd
  })

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 text-center">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
          ॐ · Calendar
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Events</h1>
        <p className="mt-1 text-sm text-slate-500">
          Everything on at the community centre, month by month.
        </p>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            ←
          </button>
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">{monthLabel}</h2>
            {cursor.y === now.getFullYear() && cursor.m === now.getMonth() ? null : (
              <button
                type="button"
                onClick={() => setCursor({ y: now.getFullYear(), m: now.getMonth() })}
                className="text-xs font-medium text-orange-600 hover:underline"
              >
                Today
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            →
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null) return <div key={`b${i}`} />
            const key = dayKey(new Date(cursor.y, cursor.m, day))
            const events = byDay[key] || []
            const isToday = key === todayKey
            return (
              <div
                key={key}
                className={`flex min-h-14 flex-col items-center justify-start rounded-lg border px-1 py-1.5 ${
                  isToday
                    ? 'border-orange-400 bg-orange-50'
                    : events.length
                      ? 'border-orange-200 bg-orange-50/50'
                      : 'border-transparent'
                }`}
              >
                <span className={`text-sm ${isToday ? 'font-bold text-orange-700' : 'text-slate-700'}`}>
                  {day}
                </span>
                {events.length > 0 && (
                  <span
                    className="mt-1 flex gap-0.5"
                    title={`${events.length} event${events.length === 1 ? '' : 's'}`}
                  >
                    {events.slice(0, 3).map((p) => (
                      <span key={p.id} className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                    ))}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-6">
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
          Events in {monthLabel}
        </h3>

        {!posts && <Spinner label="Loading events…" />}

        {posts && monthEvents.length === 0 && (
          <div className="rounded-2xl border border-dashed border-orange-200 bg-white p-10 text-center">
            <span className="block select-none text-7xl leading-none text-orange-800 opacity-10" aria-hidden="true">
              ॐ
            </span>
            <p className="mt-3 font-semibold text-slate-800">No events this month</p>
            <p className="mt-1 text-sm text-slate-500">
              Check another month, or ask an admin to schedule one.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {monthEvents.map((p) => (
            <Link
              key={p.id}
              to={`/post/${p.id}`}
              className={`flex items-center justify-between gap-3 rounded-xl border bg-white p-4 transition-colors hover:border-orange-300 ${
                isPast(p.event_date)
                  ? 'border-slate-200 opacity-70'
                  : 'border-slate-200 hover:shadow-sm'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{p.headline}</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {new Date(p.event_date).toLocaleString('en-CA', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                  {p.location ? ` · ${p.location}` : ''}
                </p>
              </div>
              {isPast(p.event_date) ? (
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                  Past
                </span>
              ) : (
                <span className="shrink-0 text-sm font-medium text-orange-600">→</span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}