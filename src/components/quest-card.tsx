import { AnimatePresence, motion } from 'motion/react'
import { useNow } from '../hooks/use-now'
import { useTimerSeconds } from '../hooks/use-progress'
import { formatDuration } from '../lib/dates'
import { formatAmount, isCleared, questTarget, stepsFor } from '../lib/progress'
import { useStore } from '../lib/store'
import type { Quest } from '../lib/types'
import { CheckIcon, PauseIcon, PlayIcon } from './icons'
import { iconSwap, softSpring } from './motion-presets'

interface QuestCardProps {
  quest: Quest
  /** Amount logged in the current period (seconds for time quests). */
  amount: number
  onOpen?: () => void
  /** Static preview: no interaction, used on the new-quest screen. */
  preview?: boolean
}

export function QuestCard({ quest, amount, onOpen, preview = false }: QuestCardProps) {
  const log = useStore((s) => s.log)
  const toggleCheck = useStore((s) => s.toggleCheck)
  const startTimer = useStore((s) => s.startTimer)
  const stopTimer = useStore((s) => s.stopTimer)
  const running = useStore((s) => s.activeTimer?.questId === quest.id)
  const celebration = useStore((s) => (s.celebration?.questId === quest.id ? s.celebration : null))
  const now = useNow(running ? 1000 : 30_000)
  const timerSeconds = useTimerSeconds(quest.id, now)

  const value = amount + timerSeconds
  const cleared = isCleared(quest, value)
  const pct = Math.min(1, value / questTarget(quest))
  const step = stepsFor(quest.goal)[1]

  let meta
  if (quest.kind === 'check') {
    meta = cleared ? 'Done' : 'Not done yet'
  } else if (quest.kind === 'time') {
    meta = (
      <>
        <b>{formatDuration(value)}</b> / {quest.goal}:00 min
      </>
    )
  } else {
    meta = (
      <>
        <b>{formatAmount(quest, value)}</b> / {quest.goal} {quest.unit}
      </>
    )
  }

  const showDone = cleared && quest.kind !== 'check' && !running

  let action
  if (quest.kind === 'check') {
    action = (
      <button
        type="button"
        className="action-btn"
        data-variant={cleared ? undefined : 'accent'}
        style={cleared ? { background: 'transparent', boxShadow: 'none', color: 'var(--ok)', placeItems: 'center end' } : undefined}
        disabled={preview}
        tabIndex={preview ? -1 : undefined}
        aria-label={cleared ? `Mark ${quest.name} as not done` : `Mark ${quest.name} as done`}
        onClick={() => toggleCheck(quest.id)}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={cleared ? 'on' : 'off'} {...iconSwap} style={{ display: 'grid', placeItems: 'center' }}>
            <CheckIcon size={cleared ? 24 : 20} />
          </motion.span>
        </AnimatePresence>
      </button>
    )
  } else if (quest.kind === 'time') {
    action = (
      <button
        type="button"
        className="action-btn"
        data-variant="accent"
        disabled={preview}
        tabIndex={preview ? -1 : undefined}
        aria-label={running ? `Pause ${quest.name} timer` : `Start ${quest.name} timer`}
        onClick={() => (running ? stopTimer() : startTimer(quest.id))}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={running ? 'pause' : 'play'} {...iconSwap} style={{ display: 'grid', placeItems: 'center' }}>
            {running ? <PauseIcon /> : <PlayIcon />}
          </motion.span>
        </AnimatePresence>
      </button>
    )
  } else {
    action = (
      <button
        type="button"
        className="action-btn"
        disabled={preview}
        tabIndex={preview ? -1 : undefined}
        aria-label={`Add ${step} ${quest.unit} to ${quest.name}`}
        onClick={() => log(quest.id, step)}
      >
        +{step}
      </button>
    )
  }

  return (
    <div className="card" data-cleared={cleared ? '' : undefined} data-compact={quest.kind === 'check' ? '' : undefined} aria-hidden={preview || undefined}>
      <div className="card-row">
        <button type="button" className="card-main" onClick={onOpen} disabled={preview || !onOpen} tabIndex={preview ? -1 : undefined}>
          <span className="card-name">{quest.name || 'Quest name'}</span>
          <span className="card-meta">{meta}</span>
        </button>
        <div className="card-action">
          <AnimatePresence initial={false} mode="popLayout">
            {showDone ? (
              <motion.div key="done" className="action-done" {...iconSwap} role="img" aria-label="Cleared">
                <CheckIcon size={24} />
              </motion.div>
            ) : (
              <motion.div key="action" {...iconSwap} style={{ position: 'absolute', inset: 0 }}>
                {action}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {quest.kind !== 'check' && (
        <div className="bar">
          <motion.span initial={false} animate={{ scaleX: pct }} transition={softSpring} />
        </div>
      )}
      {celebration && (
        <motion.span
          key={celebration.key}
          className="sheen"
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 0.9, ease: [0.2, 0, 0, 1] }}
        />
      )}
    </div>
  )
}
