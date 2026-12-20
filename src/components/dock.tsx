import { motion } from 'motion/react'
import { useNav } from '../lib/nav'
import { CalendarIcon, PlusIcon, TodayIcon } from './icons'
import { spring } from './motion-presets'

export function Dock({ current }: { current: 'today' | 'history' }) {
  const tab = useNav((s) => s.tab)
  const push = useNav((s) => s.push)

  return (
    <motion.div
      className="dock-wrap"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={spring}
    >
      <nav className="dock" aria-label="Main">
        <button type="button" className="dock-tab" aria-current={current === 'today' ? 'page' : undefined} onClick={() => tab('today')}>
          {current === 'today' && <motion.span layoutId="dock-pill" className="dock-pill" transition={spring} />}
          <TodayIcon />
          <span>Today</span>
        </button>
        <button type="button" className="dock-add" aria-label="New quest" onClick={() => push({ name: 'form', questId: null })}>
          <PlusIcon size={22} />
        </button>
        <button type="button" className="dock-tab" aria-current={current === 'history' ? 'page' : undefined} onClick={() => tab('history')}>
          {current === 'history' && <motion.span layoutId="dock-pill" className="dock-pill" transition={spring} />}
          <CalendarIcon />
          <span>History</span>
        </button>
      </nav>
    </motion.div>
  )
}
