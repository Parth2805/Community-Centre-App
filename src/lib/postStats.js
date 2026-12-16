import { supabase } from './supabase.js'
import { namesById } from './names.js'

// Batch-load per-post engagement stats for the admin Posts table.
// Costs a fixed 4 requests regardless of how many posts there are:
//   1) likes          (post_id, user_id)
//   2) rsvps          (post_id, answer, user_id)
//   3) poll_votes     (post_id, option, user_id)
//   4) profiles names (one namesById call for every liker, responder & voter)
//
// Returns { [postId]: { likes, likeNames, rsvp: {yes,maybe,no}, rsvpNames,
//                      votes, poll: {option: count}, pollNames: {option: [names]} } }.
export async function loadPostStats(postIds) {
  const ids = [...new Set((postIds || []).filter(Boolean))]
  const stats = {}
  for (const id of ids) {
    stats[id] = {
      likes: 0,
      likeNames: [],
      rsvp: { yes: 0, maybe: 0, no: 0 },
      rsvpNames: { yes: [], maybe: [], no: [] },
      votes: 0,
      poll: {},
      pollNames: {},
    }
  }
  if (ids.length === 0) return stats

  const [likesRes, rsvpsRes, votesRes] = await Promise.all([
    supabase.from('likes').select('post_id, user_id').in('post_id', ids),
    supabase.from('rsvps').select('post_id, answer, user_id').in('post_id', ids),
    supabase.from('poll_votes').select('post_id, option, user_id').in('post_id', ids),
  ])

  const likeRows = likesRes.data || []
  const rsvpRows = rsvpsRes.data || []
  const voteRows = votesRes.data || []

  // One batched names query covers likers, RSVPers and poll voters alike.
  const nameMap = await namesById([...likeRows, ...rsvpRows, ...voteRows].map((r) => r.user_id))
  for (const r of likeRows) {
    const s = stats[r.post_id]
    if (!s) continue
    s.likes += 1
    const name = nameMap[r.user_id]
    if (name) s.likeNames.push(name)
  }

  // RSVPs: yes / maybe / no breakdown + names per answer.
  for (const r of rsvpRows) {
    const s = stats[r.post_id]
    if (!s || s.rsvp[r.answer] == null) continue
    s.rsvp[r.answer] += 1
    const name = nameMap[r.user_id]
    if (name) s.rsvpNames[r.answer].push(name)
  }

  // Poll votes: total + per-option breakdown + names per option.
  for (const v of voteRows) {
    const s = stats[v.post_id]
    if (!s) continue
    s.votes += 1
    s.poll[v.option] = (s.poll[v.option] || 0) + 1
    const name = nameMap[v.user_id]
    if (name) {
      if (!s.pollNames[v.option]) s.pollNames[v.option] = []
      s.pollNames[v.option].push(name)
    }
  }

  return stats
}
