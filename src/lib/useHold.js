import { useRef } from 'react'

const HOLD_MS = 450
const MOVE_SLOP = 10

// Long-press (hold) detection, shared by the public LikeButton and the
// admin Posts table chips. A hold fires `onHold` after HOLD_MS of stillness;
// releasing early or moving more than MOVE_SLOP pixels cancels it.
//
// Returns { bind, holdFired }:
//   bind      — spread onto the element (pointer handlers + context-menu
//               suppression so mobile browsers don't pop up their menu)
//   holdFired — ref, true once a hold triggers; check and reset it in your
//               onClick so the click that follows a hold is swallowed
export function useHold(onHold, { enabled = true } = {}) {
  const timer = useRef(null)
  const startPos = useRef(null)
  const holdFired = useRef(false)

  function clear() {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }

  const bind = {
    onPointerDown(e) {
      if (!enabled) return
      startPos.current = { x: e.clientX, y: e.clientY }
      clear()
      timer.current = setTimeout(() => {
        timer.current = null
        holdFired.current = true
        if (navigator.vibrate) navigator.vibrate(30)
        onHold()
      }, HOLD_MS)
    },
    onPointerMove(e) {
      if (!timer.current || !startPos.current) return
      if (Math.hypot(e.clientX - startPos.current.x, e.clientY - startPos.current.y) > MOVE_SLOP) clear()
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onContextMenu(e) {
      if (enabled) e.preventDefault()
    },
  }

  return { bind, holdFired }
}