import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { FlameIcon, GearIcon, PlusIcon } from '../components/icons'
import { spring } from '../components/motion-presets'
import { QuestCard } from '../components/quest-card'
import { SettingsSheet } from '../components/settings-sheet'
import { useNow } from '../hooks/use-now'
import { useActiveQuests, useTotals } from '../hooks/use-progress'
import { formatLongDate } from '../lib/dates'
import { useNav } from '../lib/nav'
import { amountFor, computeStreaks, isCleared } from '../lib/progress'
import { useStore } from '../lib/store'
import type { Quest } from '../lib/types'

export function TodayScreen() {
  const quests = useActiveQuests()
  const allQuests = useStore((s) => s.quests)
  const totals = useTotals()
  const now = useNow()
  const push = useNav((s) => s.push)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const daily = quests.filter((q) => q.frequency === 'daily')
  const weekly = quests.filter((q) => q.frequency === 'weekly')
  const streak = useMemo(() => computeStreaks(allQuests, totals, now).current, [allQuests, totals, now])
  const clearedFlags = daily.map((q) => isCleared(q, amountFor(totals, q, now)))
  const clearedCount = clearedFlags.filter(Boolean).length

  const open = (q: Quest) => push({ name: 'quest', questId: q.id })

  const renderList = (list: Quest[]) => (
    <div className="list">
      <AnimatePresence initial={false} mode="popLayout">
        {list.map((q) => (
          <motion.div
            key={q.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={spring}
          >
            <QuestCard quest={q} amount={amountFor(totals, q, now)} onOpen={() => open(q)} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )

  return (
    <div className="screen grid-bg">
      <header className="today-head" style={{ position: 'relative' }}>
        <div className="head-row">
          <span className="sys" style={{ color: 'var(--acc)' }}>
            Daily quest
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {streak > 0 && (
              <span className="streak">
                <FlameIcon />
                <strong>{streak}</strong> {streak === 1 ? 'day' : 'days'}
              </span>
            )}
            <button type="button" className="icon-btn" style={{ background: 'transparent', boxShadow: 'none', marginRight: -10, color: 'var(--mu)' }} aria-label="Settings" onClick={() => setSettingsOpen(true)}>
              <GearIcon size={20} />
            </button>
          </span>
        </div>
        <h1 className="title" style={{ marginTop: 2 }}>
          {formatLongDate(now)}
        </h1>
        {daily.length > 0 && (
          <div className="segments">
            <div className="segments-track" role="img" aria-label={`${clearedCount} of ${daily.length} daily quests cleared`}>
              {clearedFlags.map((done, i) => (
                <span key={daily[i].id} className="segment">
                  <motion.span initial={false} animate={{ scaleX: done ? 1 : 0 }} transition={spring} />
                </span>
              ))}
            </div>
            <span className="caption">
              <span style={{ color: 'var(--tx)', fontWeight: 600 }}>{clearedCount}</span>/{daily.length}
            </span>
          </div>
        )}
      </header>

      {quests.length === 0 && (
        <motion.div className="win empty" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
          <span className="sys" style={{ color: 'var(--acc)' }}>
            [ System ]
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="title" style={{ fontSize: 22 }}>
              No quests yet
            </span>
            <span className="caption" style={{ fontSize: 14, lineHeight: 1.5 }}>
              Add something you want to do every day or every week, like 100 sit-ups or 10 minutes of reading.
            </span>
          </div>
          <button type="button" className="btn-primary" onClick={() => push({ name: 'form', questId: null })}>
            <PlusIcon size={18} /> Create a quest
          </button>
        </motion.div>
      )}

      {daily.length > 0 && renderList(daily)}

      {weekly.length > 0 && (
        <div className="list">
          <div className="section-head">
            <span className="sys" style={{ color: 'var(--mu)' }}>
              This week
            </span>
            <span className="caption">Resets Sunday</span>
          </div>
          {renderList(weekly)}
        </div>
      )}

      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  )
}
