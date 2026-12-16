import { supabase } from './supabase.js'
import { namesById } from './names.js'

// Batch-load per-post engagement stats for the admin Posts table.
// Costs a fixed 4 requests regardless of how many posts there are:
//   1) likes          (post_id, user_id)
//   2) rsvps          (post_id, answer)
//   3) poll_votes     (post_id, option)
//   4) profiles names (one namesById call for every liker)
//
// Returns { [postId]: { likes, likeNames, rsvp: {yes,maybe,no}, votes, poll: {option: count} } }.
export async function loadPostStats(postIds) {
  const ids = [...new Set((postIds || []).filter(Boolean))]
  const stats = {}
  for (const id of ids) {
    stats[id] = {
      likes: 0,
      likeNames: [],
      rsvp: { yes: 0, maybe: 0, no: 0 },
      votes: 0,
      poll: {},
    }
  }
  if (ids.length === 0) return stats

  const [likesRes, rsvpsRes, votesRes] = await Promise.all([
    supabase.from('likes').select('post_id, user_id').in('post_id', ids),
    supabase.from('rsvps').select('post_id, answer').in('post_id', ids),
    supabase.from('poll_votes').select('post_id, option').in('post_id', ids),
  ])

  // Likes: count + who liked (all names resolved in one batched query).
  const likeRows = likesRes.data || []
  const nameMap = await namesById(likeRows.map((r) => r.user_id))
  for (const r of likeRows) {
    const s = stats[r.post_id]
    if (!s) continue
    s.likes += 1
    const name = nameMap[r.user_id]
    if (name) s.likeNames.push(name)
  }

  // RSVPs: yes / maybe / no breakdown.
  for (const r of rsvpsRes.data || []) {
    const s = stats[r.post_id]
    if (s && s.rsvp[r.answer] != null) s.rsvp[r.answer] += 1
  }

  // Poll votes: total + per-option breakdown.
  for (const v of votesRes.data || []) {
    const s = stats[v.post_id]
    if (!s) continue
    s.votes += 1
    s.poll[v.option] = (s.poll[v.option] || 0) + 1
  }

  return stats
}
