import { useState } from 'react'
import { CONFIG } from '../lib/config.js'

// Share the post via the native share sheet (mobile) or a copied link (desktop).
// Links point at the public /post/:id page so non-members can open them too.
export default function ShareButton({ post }) {
  const [copied, setCopied] = useState(false)

  const shareLink = () => `${window.location.origin}/post/${post.id}`

  async function share() {
    const url = shareLink()
    const title = post.headline
    const text = CONFIG.COMMUNITY_NAME
      ? `${CONFIG.COMMUNITY_NAME}: ${post.headline}`
      : post.headline

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url })
        return
      } catch (err) {
        // User cancelled, or the payload was rejected — fall back to copying.
      }
    }

    try {
      await navigator.clipboard.writeText(url)
    } catch (err) {
      window.prompt('Copy this link:', url)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      type="button"
      onClick={share}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
        copied
          ? 'border-green-500 bg-green-50 text-green-700'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
      }`}
    >
      {copied ? '✅ Copied' : '↗ Share'}
    </button>
  )
}