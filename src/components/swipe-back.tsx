import { animate, motion, useDragControls, useIsPresent, useMotionValue } from 'motion/react'
import type { PointerEvent, ReactNode } from 'react'
import { useNav } from '../lib/nav'
import { spring } from './motion-presets'

/** How close to the left edge a swipe has to start. */
const EDGE_PX = 28
/** Dragging past this share of the page width goes back on release. */
const COMMIT_RATIO = 0.3
/** A quick flick goes back sooner, as long as the page has moved a little. */
const FLICK_PX_PER_S = 500
const FLICK_MIN_PX = 24

interface SwipeBackProps {
  /** Turn off when going back would lose something, such as unsaved edits. */
  enabled?: boolean
  children: ReactNode
}

/** Swipe in from the left edge to go back. The page follows the finger. */
export function SwipeBack({ enabled = true, children }: SwipeBackProps) {
  const back = useNav((s) => s.back)
  const isPresent = useIsPresent()
  const controls = useDragControls()
  const x = useMotionValue(0)

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!enabled || !isPresent || !e.isPrimary || e.pointerType === 'mouse') return
    // React also bubbles events from dialogs portalled out of this page; ignore those.
    if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return
    if (e.clientX - e.currentTarget.getBoundingClientRect().left > EDGE_PX) return
    controls.start(e)
  }

  return (
    <motion.div
      drag="x"
      dragListener={false}
      dragControls={controls}
      dragDirectionLock
      dragMomentum={false}
      dragConstraints={{ left: 0 }}
      dragElastic={0}
      // Vertical scrolling stays native; sideways movement comes to us.
      style={{ x, touchAction: 'pan-y pinch-zoom' }}
      onPointerDown={onPointerDown}
      onDragEnd={(e, info) => {
        const distance = x.get()
        const far = distance > window.innerWidth * COMMIT_RATIO
        const flicked = distance > FLICK_MIN_PX && info.velocity.x > FLICK_PX_PER_S
        // A cancelled pointer means the system took over the touch, not that it was released.
        if (e.type !== 'pointercancel' && (far || flicked)) back()
        else animate(x, 0, spring)
      }}
    >
      {children}
    </motion.div>
  )
}
