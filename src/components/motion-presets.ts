import type { Transition } from 'motion/react'

/** Snappy, no-overshoot spring used across the app. */
export const spring: Transition = { type: 'spring', duration: 0.3, bounce: 0 }
export const softSpring: Transition = { type: 'spring', duration: 0.5, bounce: 0 }

/** Contextual icon swap: scale 0.25 → 1, fade and un-blur. */
export const iconSwap = {
  initial: { opacity: 0, scale: 0.25, filter: 'blur(4px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
  exit: { opacity: 0, scale: 0.25, filter: 'blur(4px)' },
  transition: spring,
}
