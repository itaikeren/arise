import { create } from 'zustand'

export type Screen =
  | { name: 'today' }
  | { name: 'history' }
  | { name: 'quest'; questId: string }
  | { name: 'form'; questId: string | null }

interface NavState {
  stack: Screen[]
  /** 1 slides the new screen in from the right, -1 from the left. */
  direction: 1 | -1
  push: (s: Screen) => void
  replace: (s: Screen) => void
  back: () => void
  tab: (name: 'today' | 'history') => void
}

export const useNav = create<NavState>()((set) => ({
  stack: [{ name: 'today' }],
  direction: 1,
  push: (s) => set((st) => ({ stack: [...st.stack, s], direction: 1 })),
  replace: (s) => set((st) => ({ stack: [...st.stack.slice(0, -1), s], direction: 1 })),
  back: () => set((st) => (st.stack.length > 1 ? { stack: st.stack.slice(0, -1), direction: -1 } : {})),
  // Tabs sit left to right (Today, History), so switching slides toward the chosen one.
  tab: (name) =>
    set((st) => {
      const from = tabOrder(st.stack[st.stack.length - 1].name)
      return { stack: [{ name }], direction: tabOrder(name) >= from ? 1 : -1 }
    }),
}))

const tabOrder = (name: Screen['name']) => (name === 'history' ? 1 : 0)

export const screenKey = (s: Screen) =>
  s.name === 'quest' ? `quest-${s.questId}` : s.name === 'form' ? `form-${s.questId ?? 'new'}` : s.name
