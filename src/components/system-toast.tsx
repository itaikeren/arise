import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { useStore } from '../lib/store'
import { CheckIcon } from './icons'

const VISIBLE_MS = 2800

/** The "[ System ] Quest cleared" window that drops in when a quest is completed. */
export function SystemToast() {
  const celebration = useStore((s) => s.celebration)
  const dismiss = useStore((s) => s.dismissCelebration)

  useEffect(() => {
    if (!celebration) return
    const id = window.setTimeout(dismiss, VISIBLE_MS)
    return () => window.clearTimeout(id)
  }, [celebration, dismiss])

  const allDone = celebration !== null && celebration.total > 0 && celebration.cleared === celebration.total

  return (
    <div className="toast-layer" aria-live="polite">
      <AnimatePresence>
        {celebration && (
          <motion.button
            type="button"
            key={celebration.key}
            className="toast win"
            onClick={dismiss}
            initial={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', duration: 0.42, bounce: 0 }}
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
              <motion.span
                style={{ color: 'var(--ok)', display: 'grid' }}
                initial={{ scale: 0.25, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', duration: 0.4, bounce: 0, delay: 0.12 }}
              >
                <CheckIcon size={28} strokeWidth={2.2} />
              </motion.span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span className="toast-title">{allDone ? 'Daily quest complete' : 'Quest cleared'}</span>
                <span className="caption">
                  {allDone ? `Every quest cleared today. Last one: ${celebration.questName}` : `${celebration.questName} · ${celebration.detail}`}
                </span>
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
