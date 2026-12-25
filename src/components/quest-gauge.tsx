import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { iconSwap, softSpring } from './motion-presets'

const SIZE = 220
const C = SIZE / 2
const R = 88
const CIRC = 2 * Math.PI * R
const EASE_OUT = [0.23, 1, 0.32, 1] as const

/** Dots for the aura ring: uneven size and brightness so the slow spin reads as a shimmer. */
const AURA = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2
  const wave = (Math.sin(i * 1.7) + 1) / 2
  return { x: C + Math.cos(a) * 104, y: C + Math.sin(a) * 104, r: 1 + wave * 1.3, o: 0.15 + wave * 0.6 }
})

const blurSlide = {
  initial: { opacity: 0, y: 14, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -14, filter: 'blur(6px)', transition: { duration: 0.2, ease: EASE_OUT } },
  transition: { duration: 0.42, ease: EASE_OUT },
}

interface QuestGaugeProps {
  pct: number
  cleared: boolean
  value: ReactNode
  goalLabel: string
  /** Shown beside "Cleared", e.g. "100 reps". */
  clearedNote: string
  /** Changes each time the quest is freshly cleared; drives the one-off pulse. */
  celebrateKey: string | null
}

export function QuestGauge({ pct, cleared, value, goalLabel, clearedNote, celebrateKey }: QuestGaugeProps) {
  return (
    <div className="gauge">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" style={{ overflow: 'visible' }}>
        <motion.circle
          cx={C}
          cy={C}
          r="104"
          fill="none"
          stroke="var(--line)"
          strokeWidth="1"
          strokeDasharray="1.5 9.39"
          initial={false}
          animate={{ opacity: cleared ? 0 : 1 }}
          transition={{ duration: 0.3 }}
        />

        <AnimatePresence initial={false}>
          {cleared && (
            <motion.g
              key="aura"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.15 }}
              style={{ transformBox: 'view-box', transformOrigin: 'center' }}
            >
              <motion.g
                animate={{ rotate: 360 }}
                transition={{ duration: 36, ease: 'linear', repeat: Infinity }}
                style={{ transformBox: 'view-box', transformOrigin: 'center' }}
              >
                {AURA.map((d, i) => (
                  <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="var(--ok)" opacity={d.o} />
                ))}
              </motion.g>
            </motion.g>
          )}
        </AnimatePresence>

        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--track)" strokeWidth="10" />
        <motion.circle
          cx={C}
          cy={C}
          r={R}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          transform={`rotate(-90 ${C} ${C})`}
          initial={false}
          animate={{ strokeDashoffset: CIRC * (1 - pct), stroke: cleared ? 'var(--ok)' : 'var(--acc)' }}
          transition={softSpring}
        />

        {celebrateKey && (
          <motion.circle
            key={celebrateKey}
            cx={C}
            cy={C}
            r={R}
            fill="none"
            stroke="var(--ok)"
            strokeWidth="2"
            initial={{ opacity: 0.55, scale: 1 }}
            animate={{ opacity: 0, scale: 1.24 }}
            transition={{ duration: 0.9, ease: EASE_OUT }}
            style={{ transformBox: 'view-box', transformOrigin: 'center' }}
          />
        )}
      </svg>

      <div className="gauge-center">
        {/* Both states sit stacked in one fixed box, so swapping them never moves layout. */}
        <div className="gauge-swap">
          <AnimatePresence initial={false}>
            {cleared ? (
              <motion.svg
                key="check"
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                role="img"
                aria-label="Cleared"
                {...blurSlide}
              >
                <motion.path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  stroke="var(--ok)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.14 }}
                />
              </motion.svg>
            ) : (
              <motion.span key="value" className="gauge-value" {...blurSlide}>
                {value}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <span className="gauge-sub">
          <AnimatePresence initial={false}>
            {cleared ? (
              <motion.span key="c" className="sys" style={{ color: 'var(--ok)' }} {...iconSwap}>
                {clearedNote ? `Cleared · ${clearedNote}` : 'Cleared'}
              </motion.span>
            ) : (
              <motion.span key="g" className="caption" style={{ fontSize: 14 }} {...iconSwap}>
                {goalLabel}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>
    </div>
  )
}
