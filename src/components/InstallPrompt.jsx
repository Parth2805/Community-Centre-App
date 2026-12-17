import { useEffect, useState } from 'react'
import { CONFIG } from '../lib/config.js'

const DISMISSED_KEY = 'install_banner_dismissed'

// Safari on iOS has no install API at all — the best we can do is point the
// visitor at Share → "Add to Home Screen". Detect iPhone/iPad (iPadOS 13+
// reports itself as a Mac, so fall back to the touch-points check).
function isIos() {
  if (typeof navigator === 'undefined') return false
  return (
    /iP(hone|ad|od)/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

// Bottom install banner: one tap on Android/desktop Chrome (native
// beforeinstallprompt), a guided Share → Add to Home Screen hint on iOS.
// Dismiss is remembered per device, and it never shows once the site is
// actually installed (display-mode: standalone).
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null) // captured beforeinstallprompt event
  const [installed, setInstalled] = useState(false)
  const [dismissed, setDismissed] = useState(
    () => typeof localStorage !== 'undefined' && localStorage.getItem(DISMISSED_KEY) === '1'
  )

  // Running from the home screen reports standalone — hide the banner in that case.
  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone), (display-mode: window-controls-overlay)')
    const update = () => setInstalled(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Chrome/Edge (Android + desktop) fire beforeinstallprompt when the site is
  // installable. Suppress the browser's own bubble and keep the event so our
  // button can trigger the native install dialog.
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault()
      setDeferred(e)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  // Only show where there's something actionable: a real install prompt
  // (Android/desktop Chrome) or the iOS Share-sheet path.
  if (dismissed || installed || (deferred === null && !isIos())) return null

  function dismiss() {
    localStorage.setItem(DISMISSED_KEY, '1')
    setDismissed(true)
  }

  async function install() {
    if (!deferred) return
    deferred.prompt()
    try {
      await deferred.userChoice
    } finally {
      // Don't keep a stale prompt around (also covers the user cancelling).
      setDeferred(null)
    }
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-5xl items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
        <img src="/icon.svg" alt="" className="h-10 w-10 shrink-0 rounded-lg" />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">
            Install the {CONFIG.COMMUNITY_NAME} app
          </p>
          {deferred ? (
            <p className="text-xs text-slate-500">
              Free and no app store — it opens full-screen, like a native app.
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              Tap the Share button
              <svg viewBox="0 0 16 16" className="mx-1 inline h-3.5 w-3.5 align-[-2px] text-slate-600" fill="currentColor" aria-hidden="true">
                <path d="M8 1.2 11.4 4.6H9.5V8.2H6.5V4.6H4.6L8 1.2Z" />
                <path d="M3.5 6.5H5v4.5h6V6.5h1.5V11a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1V6.5Z" />
              </svg>
              in the toolbar, then &ldquo;Add to Home Screen&rdquo;.
            </p>
          )}
        </div>

        {deferred && (
          <button
            onClick={install}
            className="shrink-0 rounded-lg bg-orange-600 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-700"
          >
            Install
          </button>
        )}

        <button
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>
    </div>
  )
}