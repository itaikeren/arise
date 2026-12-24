import { useEffect, useRef } from 'react'
import { Toaster, toast } from 'sonner'
import { useStore, type Celebration } from '../lib/store'
import { CheckIcon } from './icons'

const VISIBLE_MS = 2800
/** A press that moves further than this is a swipe, not a tap. */
const TAP_SLOP_PX = 8
const TOP_OFFSET = { top: 'calc(var(--safe-top) + 12px)' }

/**
 * The "[ System ] Quest cleared" window that drops in when a quest is completed.
 * Sonner handles the motion, timer and swipe; the look is ours.
 */
export function SystemToast() {
  const celebration = useStore((s) => s.celebration)
  const dismiss = useStore((s) => s.dismissCelebration)

  useEffect(() => {
    if (!celebration) return
    const { key } = celebration
    const clear = () => dismiss(key)
    toast.custom(() => <ToastCard celebration={celebration} />, {
      id: key,
      duration: VISIBLE_MS,
      onDismiss: clear,
      onAutoClose: clear,
    })
    // A newer quest replaces this toast instead of stacking on it.
    return () => {
      toast.dismiss(key)
    }
  }, [celebration, dismiss])

  return (
    <Toaster
      theme="dark"
      position="top-center"
      visibleToasts={1}
      offset={TOP_OFFSET}
      mobileOffset={TOP_OFFSET}
      swipeDirections={['top', 'left', 'right']}
      toastOptions={{ className: 'toast-item' }}
    />
  )
}

function ToastCard({ celebration }: { celebration: Celebration }) {
  const pressStart = useRef({ x: 0, y: 0 })
  const allDone = celebration.total > 0 && celebration.cleared === celebration.total

  return (
    <div
      className="toast win"
      onPointerDown={(e) => {
        pressStart.current = { x: e.clientX, y: e.clientY }
      }}
      onClick={(e) => {
        const moved = Math.hypot(e.clientX - pressStart.current.x, e.clientY - pressStart.current.y)
        if (moved <= TAP_SLOP_PX) toast.dismiss(celebration.key)
      }}
    >
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <span className="sys" style={{ color: 'var(--acc)' }}>
          [ System ]
        </span>
        {celebration.total > 0 && (
          <span className="caption">
            {celebration.cleared}/{celebration.total} today
          </span>
        )}
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ color: 'var(--ok)', display: 'grid' }}>
          <CheckIcon size={28} strokeWidth={2.2} />
        </span>
        <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="toast-title">{allDone ? 'Daily quest complete' : 'Quest cleared'}</span>
          <span className="caption">
            {allDone ? `Every quest cleared today. Last one: ${celebration.questName}` : `${celebration.questName} · ${celebration.detail}`}
          </span>
        </span>
      </span>
    </div>
  )
}
