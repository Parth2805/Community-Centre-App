import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from '../components/Spinner.jsx'
import MembersTable from '../components/MembersTable.jsx'
import PostsTable from '../components/PostsTable.jsx'
import ApprovalToggle from '../components/ApprovalToggle.jsx'
import { loadPostStats } from '../lib/postStats.js'

export default function AdminDashboard() {
  const { user } = useAuth()
  const [tab, setTab] = useState('members')
  const [members, setMembers] = useState(null)
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const loadMembers = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('status', { ascending: true })
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setMembers(data || [])
  }, [])

  const loadPosts = useCallback(async () => {
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles!posts_created_by_fkey(full_name, role)')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) {
      setError(error.message)
      return
    }
    const list = data || []
    // Attach per-post engagement stats for the Activity column. If this
    // fails (e.g. tables missing) the table still renders with empty stats.
    let stats = {}
    try {
      stats = await loadPostStats(list.map((p) => p.id))
    } catch {
      stats = {}
    }
    setPosts(list.map((p) => ({ ...p, stats: stats[p.id] })))
  }, [])

  useEffect(() => {
    loadMembers()
    loadPosts()
  }, [loadMembers, loadPosts])

  async function updateMember(row, patch) {
    setBusyId(row.id)
    const { error } = await supabase.from('profiles').update(patch).eq('id', row.id)
    setBusyId(null)
    if (error) setError(error.message)
    else loadMembers()
  }

  async function deletePost(row) {
    setBusyId('post-' + row.id)
    const { error } = await supabase.from('posts').delete().eq('id', row.id)
    setBusyId(null)
    if (error) setError(error.message)
    else loadPosts()
  }

  // Per-row Pin/Unpin: flips posts.is_pinned so the feed sorts pinned first.
  async function togglePin(row) {
    setBusyId('pin-' + row.id)
    const { error } = await supabase
      .from('posts')
      .update({ is_pinned: !row.is_pinned })
      .eq('id', row.id)
    setBusyId(null)
    if (error) setError(error.message)
    else loadPosts()
  }

  // Per-row "Send reminder" action. Calls the admin-reminder Edge Function
  // with the post id; targeting/exclusivity are enforced server-side.
  // Returns the parsed JSON response so RemindCell can show inline feedback.
  async function remindPost(post) {
    const session = await supabase.auth.getSession()
    const token = session.data.session?.access_token
    if (!token) throw new Error('Not signed in as admin')
    const res = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-reminder`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ post_id: post.id }),
      }
    )
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new Error(data?.error || data?.message || `HTTP ${res.status}`)
    return data
  }

  const tabBtn = (name) =>
    `flex-1 rounded-md px-3 py-2 ${tab === name ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin</h1>
          <p className="text-sm text-slate-500">Approve members and manage posts.</p>
        </div>
        <Link
          to="/admin/new"
          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          + New Post
        </Link>
      </div>

      <div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1 text-sm font-medium">
        <button onClick={() => setTab('members')} className={tabBtn('members')}>
          Members
        </button>
        <button onClick={() => setTab('posts')} className={tabBtn('posts')}>
          Posts
        </button>
        <button onClick={() => setTab('settings')} className={tabBtn('settings')}>
          Settings
        </button>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {tab === 'members' &&
        (members ? (
          <MembersTable members={members} currentUserId={user.id} busyId={busyId} onUpdate={updateMember} />
        ) : (
          <Spinner label="Loading members…" />
        ))}

      {tab === 'posts' &&
        (posts ? (
          <PostsTable
            posts={posts}
            busyId={busyId}
            onDelete={deletePost}
            onRemind={remindPost}
            onTogglePin={togglePin}
          />
        ) : (
          <Spinner label="Loading posts…" />
        ))}

      {tab === 'settings' && <ApprovalToggle />}
    </div>
  )
}
