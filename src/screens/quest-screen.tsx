import { NumberField } from '@base-ui/react/number-field'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { BackIcon, EditIcon, PauseIcon, PlayIcon } from '../components/icons'
import { iconSwap, spring } from '../components/motion-presets'
import { QuestGauge } from '../components/quest-gauge'
import { RollingAmount, RollingClock } from '../components/rolling-value'
import { SwipeBack } from '../components/swipe-back'
import { useNow } from '../hooks/use-now'
import { useTimerSeconds, useTotals } from '../hooks/use-progress'
import { formatClock, formatDuration, periodKey } from '../lib/dates'
import { useNav } from '../lib/nav'
import { amountFor, formatAmount, isCleared, questTarget, stepsFor } from '../lib/progress'
import { useStore } from '../lib/store'
import type { Entry, Quest } from '../lib/types'

export function QuestScreen({ questId }: { questId: string }) {
  const quest = useStore((s) => s.quests.find((q) => q.id === questId))
  return <SwipeBack>{quest ? <QuestDetail quest={quest} /> : <MissingQuest />}</SwipeBack>
}

function MissingQuest() {
  const back = useNav((s) => s.back)
  return (
    <div className="screen plain">
      <button type="button" className="icon-btn" aria-label="Back" onClick={back}>
        <BackIcon />
      </button>
      <p className="caption">This quest no longer exists.</p>
    </div>
  )
}

function QuestDetail({ quest }: { quest: Quest }) {
  const back = useNav((s) => s.back)
  const push = useNav((s) => s.push)
  const allEntries = useStore((s) => s.entries)
  const log = useStore((s) => s.log)
  const undoLast = useStore((s) => s.undoLast)
  const toggleCheck = useStore((s) => s.toggleCheck)
  const startTimer = useStore((s) => s.startTimer)
  const stopTimer = useStore((s) => s.stopTimer)
  const running = useStore((s) => s.activeTimer?.questId === quest.id)
  const celebrateKey = useStore((s) => (s.celebration?.questId === quest.id ? s.celebration.key : null))
  const totals = useTotals()
  const now = useNow(running ? 1000 : 30_000)
  const timerSeconds = useTimerSeconds(quest.id, now)
  const [custom, setCustom] = useState<number | null>(null)

  const value = amountFor(totals, quest, now) + timerSeconds
  const cleared = isCleared(quest, value)
  const pct = Math.min(1, value / questTarget(quest))
  const current = periodKey(quest.frequency, now)
  const periodEntries: Entry[] = allEntries
    .filter((e) => e.questId === quest.id && periodKey(quest.frequency, new Date(e.at)) === current)
    .reverse()

  const isTime = quest.kind === 'time'
  const unitLabel = isTime ? 'min' : quest.unit
  const subtitle = `${quest.frequency === 'daily' ? 'Daily' : 'Weekly'} · ${
    quest.kind === 'check' ? 'Check off' : `${quest.goal} ${unitLabel}`
  }`
  const centerValue = quest.kind === 'check' ? '0/1' : isTime ? <RollingClock seconds={value} /> : <RollingAmount value={value} />
  const goalLabel = quest.kind === 'check' ? 'Not done yet' : isTime ? `of ${quest.goal}:00 min` : `of ${quest.goal} ${quest.unit}`

  const addCustom = () => {
    if (custom === null || custom <= 0) return
    log(quest.id, isTime ? Math.round(custom * 60) : custom)
    setCustom(null)
  }

  const formatEntry = (e: Entry) => (isTime ? `+${formatDuration(e.amount)}` : quest.kind === 'check' ? 'Done' : `+${formatAmount(quest, e.amount)}`)

  return (
    <div className="screen plain grid-bg">
      <div className="topbar" style={{ position: 'relative' }}>
        <button type="button" className="icon-btn" aria-label="Back" onClick={back}>
          <BackIcon style={{ translate: '-1px 0' }} />
        </button>
        <span className="sys">{quest.frequency === 'daily' ? 'Daily quest' : 'Weekly quest'}</span>
        <button type="button" className="icon-btn" aria-label="Edit quest" onClick={() => push({ name: 'form', questId: quest.id })}>
          <EditIcon size={18} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, position: 'relative' }}>
        <h1 className="title">{quest.name}</h1>
        <span className="caption">{subtitle}</span>
      </div>

      <QuestGauge
        pct={pct}
        cleared={cleared}
        value={centerValue}
        goalLabel={goalLabel}
        clearedNote={quest.kind === 'check' ? '' : isTime ? formatDuration(value) : `${formatAmount(quest, value)} ${quest.unit}`}
        celebrateKey={celebrateKey}
      />

      {quest.kind === 'count' && (
        <div className="quick-grid">
          {stepsFor(quest.goal).map((n) => (
            <button key={n} type="button" className="quick-btn" onClick={() => log(quest.id, n)}>
              +{n}
            </button>
          ))}
        </div>
      )}

      {isTime && (
        <>
          <button type="button" className="btn-primary" onClick={() => (running ? stopTimer() : startTimer(quest.id))}>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span key={running ? 'p' : 's'} {...iconSwap} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {running ? <PauseIcon /> : <PlayIcon />}
                {running ? 'Pause timer' : value > 0 ? 'Resume timer' : 'Start timer'}
              </motion.span>
            </AnimatePresence>
          </button>
          <div className="quick-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            {[1, 5, 10].map((m) => (
              <button key={m} type="button" className="quick-btn" onClick={() => log(quest.id, m * 60)}>
                +{m} min
              </button>
            ))}
          </div>
        </>
      )}

      {quest.kind === 'check' && (
        <button
          type="button"
          className="btn-primary"
          style={cleared ? { background: 'var(--ok-soft)', color: 'var(--ok)', boxShadow: 'inset 0 0 0 1px var(--ok-line)' } : undefined}
          onClick={() => toggleCheck(quest.id)}
        >
          {cleared ? 'Done · tap to undo' : 'Mark as done'}
        </button>
      )}

      {quest.kind !== 'check' && (
        <div className="amount-row">
          <NumberField.Root value={custom} onValueChange={(v) => setCustom(v)} min={0} step="any" style={{ flex: '1 1 auto', minWidth: 0 }}>
            <NumberField.Group className="amount-field">
              <NumberField.Input
                placeholder="Custom amount"
                aria-label={`Custom amount in ${unitLabel}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addCustom()
                }}
              />
              <span className="caption" style={{ fontSize: 14 }}>
                {unitLabel}
              </span>
            </NumberField.Group>
          </NumberField.Root>
          <button type="button" className="amount-add" disabled={custom === null || custom <= 0} onClick={addCustom}>
            Add
          </button>
        </div>
      )}

      <section style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="section-head" style={{ alignItems: 'center' }}>
          <span className="sys" style={{ color: 'var(--mu)' }}>
            {quest.frequency === 'daily' ? 'Today’s log' : 'This week’s log'}
          </span>
          {periodEntries.length > 0 && quest.kind !== 'check' && (
            <button type="button" className="btn-text" onClick={() => undoLast(quest.id)}>
              Undo last
            </button>
          )}
        </div>
        {periodEntries.length === 0 ? (
          <p className="empty-log">Nothing logged yet.</p>
        ) : (
          <AnimatePresence initial={false}>
            {periodEntries.map((e) => (
              <motion.div
                key={e.id}
                className="log-row"
                layout
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={spring}
                style={{ overflow: 'hidden' }}
              >
                <span className="caption" style={{ fontSize: 14 }}>
                  {quest.frequency === 'weekly'
                    ? `${new Date(e.at).toLocaleDateString('en-US', { weekday: 'short' })} ${formatClock(new Date(e.at))}`
                    : formatClock(new Date(e.at))}
                </span>
                <span style={{ fontWeight: 600 }}>{formatEntry(e)}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </section>
    </div>
  )
}
