import { AnimatePresence, MotionConfig, motion, type Variants } from 'motion/react'
import { useEffect, useLayoutEffect } from 'react'
import { Dock } from './components/dock'
import { SystemToast } from './components/system-toast'
import { buildTotals, amountFor, questTarget } from './lib/progress'
import { screenKey, useNav, type Screen } from './lib/nav'
import { useStore } from './lib/store'
import { applyTheme } from './lib/theme'
import { FormScreen } from './screens/form-screen'
import { HistoryScreen } from './screens/history-screen'
import { QuestScreen } from './screens/quest-screen'
import { TodayScreen } from './screens/today-screen'

// Screens slide sideways and pass under the floating dock. Transform strings keep
// the motion on the compositor; the strong ease-out makes it feel immediate.
const variants: Variants = {
  enter: (dir: number) => ({ opacity: 0, transform: `translateX(${dir * 28}%)` }),
  center: { opacity: 1, transform: 'translateX(0%)' },
  // The outgoing screen fades fast so the two never read as one double-exposed page.
  exit: (dir: number) => ({
    opacity: 0,
    transform: `translateX(${dir * -18}%)`,
    transition: { opacity: { duration: 0.12 }, transform: { duration: 0.3, ease: [0.23, 1, 0.32, 1] } },
  }),
}

const screenTransition = {
  transform: { duration: 0.38, ease: [0.23, 1, 0.32, 1] },
  opacity: { duration: 0.24, ease: [0.23, 1, 0.32, 1] },
} as const

function renderScreen(s: Screen) {
  switch (s.name) {
    case 'today':
      return <TodayScreen />
    case 'history':
      return <HistoryScreen />
    case 'quest':
      return <QuestScreen questId={s.questId} />
    case 'form':
      return <FormScreen questId={s.questId} />
  }
}

/** Stops a running timer once it reaches the goal, so the quest clears on its own. */
function useTimerWatcher() {
  const timer = useStore((s) => s.activeTimer)
  useEffect(() => {
    if (!timer) return
    const check = () => {
      const { quests, entries, stopTimer } = useStore.getState()
      const q = quests.find((x) => x.id === timer.questId)
      if (!q) return
      const now = new Date()
      const logged = amountFor(buildTotals(quests, entries), q, now)
      const running = (now.getTime() - new Date(timer.startedAt).getTime()) / 1000
      if (logged < questTarget(q) && logged + running >= questTarget(q)) stopTimer()
    }
    check()
    const id = window.setInterval(check, 1000)
    return () => window.clearInterval(id)
  }, [timer])
}

export function App() {
  const hydrated = useStore((s) => s.hydrated)
  const theme = useStore((s) => s.theme)
  const stack = useNav((s) => s.stack)
  const direction = useNav((s) => s.direction)
  const screen = stack[stack.length - 1]
  const key = screenKey(screen)
  const root = stack.length === 1 && (screen.name === 'today' || screen.name === 'history') ? screen.name : null

  useTimerWatcher()

  useLayoutEffect(() => applyTheme(theme), [theme])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [key])

  if (!hydrated) return null

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          <motion.main
            key={key}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={screenTransition}
          >
            {renderScreen(screen)}
          </motion.main>
        </AnimatePresence>
        <AnimatePresence initial={false}>{root && <Dock key="dock" current={root} />}</AnimatePresence>
        <SystemToast />
      </div>
    </MotionConfig>
  )
}
