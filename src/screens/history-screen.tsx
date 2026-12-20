import { AnimatePresence, motion, type Variants } from 'motion/react'
import { useMemo, useState } from 'react'
import { BackIcon, CheckIcon, FlameIcon, ForwardIcon } from '../components/icons'
import { softSpring } from '../components/motion-presets'
import { useNow } from '../hooks/use-now'
import { useTotals } from '../hooks/use-progress'
import { addDays, dayKey, formatDuration, formatMonth, formatShortDate, formatWeekday, parseDayKey, startOfWeek } from '../lib/dates'
import { amountFor, computeStreaks, daySummary, formatAmount, isActiveOn, isCleared, questTarget } from '../lib/progress'
import { useStore } from '../lib/store'
import type { Quest } from '../lib/types'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

type DayState = 'all' | 'partial' | 'none' | 'future'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

const monthVariants: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 20, filter: 'blur(4px)' }),
  center: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { duration: 0.24, ease: EASE_OUT } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -12, filter: 'blur(4px)', transition: { duration: 0.12, ease: EASE_OUT } }),
}

export function HistoryScreen() {
  const quests = useStore((s) => s.quests)
  const totals = useTotals()
  const now = useNow()
  const todayKey = dayKey(now)
  const today = useMemo(() => parseDayKey(todayKey), [todayKey])
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(today)
  const [dir, setDir] = useState(0)

  const streaks = useMemo(() => computeStreaks(quests, totals, now), [quests, totals, now])
  const isCurrentMonth = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()

  const cells = useMemo(() => {
    const lead = month.getDay()
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    const out: ({ date: Date; state: DayState; cleared: number; total: number } | null)[] = []
    for (let i = 0; i < lead; i++) out.push(null)
    for (let d = 1; d <= count; d++) {
      const date = new Date(month.getFullYear(), month.getMonth(), d)
      if (dayKey(date) > dayKey(today)) {
        out.push({ date, state: 'future', cleared: 0, total: 0 })
        continue
      }
      const s = daySummary(quests, totals, date)
      const state: DayState = s.total === 0 ? 'none' : s.cleared === s.total ? 'all' : 'partial'
      out.push({ date, state, ...s })
    }
    return out
  }, [month, quests, totals, today])

  const monthStats = useMemo(() => {
    // An unfinished today isn't a missed day yet, so it only counts once cleared.
    const tracked = cells.filter(
      (c) => c && (c.state === 'all' || (c.state === 'partial' && dayKey(c.date) !== todayKey)),
    )
    const all = tracked.filter((c) => c?.state === 'all').length
    return { all, tracked: tracked.length }
  }, [cells, todayKey])

  const changeMonth = (delta: number) => {
    setDir(delta)
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1))
  }

  const dayDaily = quests.filter((q) => q.frequency === 'daily' && isActiveOn(q, selected))
  const weekStart = startOfWeek(selected)
  const dayWeekly = quests.filter((q) => q.frequency === 'weekly' && (isActiveOn(q, selected) || isActiveOn(q, addDays(weekStart, 6))))
  const selSummary = daySummary(quests, totals, selected)
  const isToday = dayKey(selected) === dayKey(today)
  const rate = monthStats.tracked > 0 ? Math.round((monthStats.all / monthStats.tracked) * 100) : 0

  return (
    <div className="screen" style={{ gap: 18 }}>
      <header style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="sys" style={{ color: 'var(--acc)' }}>
            Record
          </span>
          <h1 className="title">{formatMonth(month, month.getFullYear() !== today.getFullYear())}</h1>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => changeMonth(-1)}>
            <BackIcon size={18} style={{ translate: '-1px 0' }} />
          </button>
          <button type="button" className="icon-btn" aria-label="Next month" disabled={isCurrentMonth} style={isCurrentMonth ? { opacity: 0.35 } : undefined} onClick={() => changeMonth(1)}>
            <ForwardIcon size={18} style={{ translate: '1px 0' }} />
          </button>
        </div>
      </header>

      <div className="stats">
        <div className="stat surface">
          <span className="stat-value">
            <FlameIcon />
            {streaks.current}
          </span>
          <span className="stat-label">Day streak</span>
        </div>
        <div className="stat surface">
          <span className="stat-value">{streaks.best}</span>
          <span className="stat-label">Best streak</span>
        </div>
        <div className="stat surface">
          <span className="stat-value" style={{ color: monthStats.tracked ? 'var(--ok)' : 'var(--fa)' }}>
            {monthStats.tracked ? `${rate}%` : '–'}
          </span>
          <span className="stat-label">
            {monthStats.all}/{monthStats.tracked} days
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflow: 'hidden', padding: 5, margin: -5 }}>
        <div className="cal-head">
          {WEEKDAYS.map((d) => (
            <span key={d} className="sys">
              {d}
            </span>
          ))}
        </div>
        {/* "wait" so the old month is gone before the new one arrives: overlapping
            grids of numbers read as ghosts. Quick exit, short blurred slide in. */}
        <AnimatePresence initial={false} mode="wait" custom={dir}>
          <motion.div
            key={dayKey(month)}
            className="cal"
            custom={dir}
            variants={monthVariants}
            initial="enter"
            animate="center"
            exit="exit"
          >
            {cells.map((c, i) =>
              c === null ? (
                <span key={`b${i}`} />
              ) : (
                <button
                  key={dayKey(c.date)}
                  type="button"
                  className="cal-day"
                  data-state={c.state}
                  data-today={dayKey(c.date) === dayKey(today) ? '' : undefined}
                  aria-pressed={dayKey(c.date) === dayKey(selected)}
                  aria-label={`${formatShortDate(c.date)}: ${
                    c.state === 'future' ? 'upcoming' : c.state === 'none' ? 'no quests' : `${c.cleared} of ${c.total} cleared`
                  }`}
                  disabled={c.state === 'future'}
                  onClick={() => setSelected(c.date)}
                >
                  <span>{c.date.getDate()}</span>
                  {c.state === 'all' && <CheckIcon size={12} strokeWidth={3.2} />}
                  {c.state === 'partial' && (
                    <span className="cal-sub" style={c.cleared === 0 ? { color: 'var(--fa)' } : undefined}>
                      {c.cleared}/{c.total}
                    </span>
                  )}
                </button>
              ),
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="section-head" style={{ padding: '0 2px' }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>
            {isToday ? 'Today' : formatWeekday(selected)}, {formatShortDate(selected)}
          </span>
          <span className="caption" style={{ fontWeight: 500, color: selSummary.total && selSummary.cleared === selSummary.total ? 'var(--ok)' : undefined }}>
            {selSummary.total === 0
              ? 'No daily quests'
              : selSummary.cleared === selSummary.total
                ? 'All cleared'
                : selSummary.cleared === 0 && !isToday
                  ? 'Missed'
                  : `${selSummary.cleared} of ${selSummary.total} cleared`}
          </span>
        </div>

        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={dayKey(selected)}
            initial={{ opacity: 0, y: 6, filter: 'blur(3px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.22, ease: EASE_OUT } }}
            exit={{ opacity: 0, filter: 'blur(3px)', transition: { duration: 0.1 } }}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {dayDaily.length > 0 && (
              <div className="day-card surface">
                {dayDaily.map((q) => (
                  <DayRow key={q.id} quest={q} amount={amountFor(totals, q, selected)} />
                ))}
              </div>
            )}
            {dayWeekly.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span className="sys" style={{ color: 'var(--mu)', padding: '0 2px' }}>
                  Week of {formatShortDate(weekStart)}
                </span>
                <div className="day-card surface">
                  {dayWeekly.map((q) => (
                    <DayRow key={q.id} quest={q} amount={amountFor(totals, q, selected)} />
                  ))}
                </div>
              </div>
            )}
            {dayDaily.length === 0 && dayWeekly.length === 0 && <p className="empty-log">No quests on this day.</p>}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  )
}

function DayRow({ quest, amount }: { quest: Quest; amount: number }) {
  const done = isCleared(quest, amount)
  const pct = Math.min(1, amount / questTarget(quest))
  const value =
    quest.kind === 'check'
      ? formatAmount(quest, amount)
      : quest.kind === 'time'
        ? `${formatDuration(amount)} / ${quest.goal}:00`
        : `${formatAmount(quest, amount)} / ${quest.goal}`
  return (
    <div className="day-row">
      <div className="day-row-top">
        <span className="day-row-name">
          {done ? (
            <span style={{ color: 'var(--ok)', display: 'grid' }} role="img" aria-label="Cleared">
              <CheckIcon size={14} strokeWidth={3} />
            </span>
          ) : (
            <span style={{ width: 14, height: 14, display: 'grid', placeItems: 'center' }} aria-hidden="true">
              <span style={{ width: 8, height: 8, borderRadius: 4, boxShadow: 'inset 0 0 0 1.5px var(--fa)' }} />
            </span>
          )}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{quest.name}</span>
        </span>
        <span style={{ fontWeight: 600, color: done ? 'var(--ok)' : 'var(--mu)', whiteSpace: 'nowrap' }}>{value}</span>
      </div>
      {quest.kind !== 'check' && (
        <div className="bar">
          <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: pct }} transition={softSpring} style={{ background: done ? 'var(--ok)' : 'var(--acc)' }} />
        </div>
      )}
    </div>
  )
}
