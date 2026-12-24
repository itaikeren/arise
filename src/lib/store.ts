import { del, get, set } from 'idb-keyval'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { periodKey } from './dates'
import { amountFor, buildTotals, daySummary, isCleared } from './progress'
import type { ActiveTimer, Entry, Quest, QuestInput, ThemeName } from './types'

const idbStorage: StateStorage = {
  getItem: async (name) => (await get<string>(name)) ?? null,
  setItem: (name, value) => set(name, value),
  removeItem: (name) => del(name),
}

export interface Celebration {
  key: string
  questId: string
  questName: string
  detail: string
  cleared: number
  total: number
}

interface PersistedState {
  quests: Quest[]
  entries: Entry[]
  activeTimer: ActiveTimer | null
  theme: ThemeName
}

interface StoreState extends PersistedState {
  hydrated: boolean
  celebration: Celebration | null
  addQuest: (input: QuestInput) => void
  updateQuest: (id: string, input: QuestInput) => void
  archiveQuest: (id: string) => void
  log: (questId: string, amount: number) => void
  undoLast: (questId: string) => void
  toggleCheck: (questId: string) => void
  startTimer: (questId: string) => void
  stopTimer: () => void
  setTheme: (theme: ThemeName) => void
  replaceData: (data: BackupData) => void
  /** Clears the celebration with this key; a newer one is left alone. */
  dismissCelebration: (key: string) => void
}

export interface BackupData {
  version: 1
  quests: Quest[]
  entries: Entry[]
}

const newId = () => crypto.randomUUID()

function celebrationFor(
  quests: Quest[],
  before: Entry[],
  after: Entry[],
  questId: string,
): Celebration | null {
  const q = quests.find((x) => x.id === questId)
  if (!q) return null
  const now = new Date()
  const was = amountFor(buildTotals(quests, before), q, now)
  const afterTotals = buildTotals(quests, after)
  const is = amountFor(afterTotals, q, now)
  if (isCleared(q, was) || !isCleared(q, is)) return null
  const summary = daySummary(quests, afterTotals, now)
  const detail =
    q.kind === 'check'
      ? q.frequency === 'weekly'
        ? 'Weekly quest'
        : 'Daily quest'
      : q.kind === 'time'
        ? `${q.goal}:00 min`
        : `${q.goal} ${q.unit}`
  return { key: newId(), questId, questName: q.name, detail, ...summary }
}

export const useStore = create<StoreState>()(
  persist(
    (setState, getState) => ({
      quests: [],
      entries: [],
      activeTimer: null,
      theme: 'system-blue',
      hydrated: false,
      celebration: null,

      addQuest: (input) =>
        setState((s) => ({
          quests: [...s.quests, { ...input, id: newId(), createdAt: new Date().toISOString(), archivedAt: null }],
        })),

      updateQuest: (id, input) =>
        setState((s) => ({ quests: s.quests.map((q) => (q.id === id ? { ...q, ...input } : q)) })),

      archiveQuest: (id) =>
        setState((s) => ({
          quests: s.quests.map((q) => (q.id === id ? { ...q, archivedAt: new Date().toISOString() } : q)),
          activeTimer: s.activeTimer?.questId === id ? null : s.activeTimer,
        })),

      log: (questId, amount) => {
        if (!Number.isFinite(amount) || amount <= 0) return
        const s = getState()
        const entries = [...s.entries, { id: newId(), questId, amount, at: new Date().toISOString() }]
        const celebration = celebrationFor(s.quests, s.entries, entries, questId)
        setState(celebration ? { entries, celebration } : { entries })
      },

      undoLast: (questId) =>
        setState((s) => {
          const q = s.quests.find((x) => x.id === questId)
          if (!q) return {}
          const current = periodKey(q.frequency, new Date())
          const idx = s.entries.findLastIndex(
            (e) => e.questId === questId && periodKey(q.frequency, new Date(e.at)) === current,
          )
          if (idx < 0) return {}
          return { entries: s.entries.filter((_, i) => i !== idx) }
        }),

      toggleCheck: (questId) => {
        const s = getState()
        const q = s.quests.find((x) => x.id === questId)
        if (!q) return
        const now = new Date()
        const done = isCleared(q, amountFor(buildTotals(s.quests, s.entries), q, now))
        if (done) {
          const current = periodKey(q.frequency, now)
          setState({
            entries: s.entries.filter(
              (e) => !(e.questId === questId && periodKey(q.frequency, new Date(e.at)) === current),
            ),
          })
        } else {
          getState().log(questId, 1)
        }
      },

      startTimer: (questId) => {
        if (getState().activeTimer) getState().stopTimer()
        setState({ activeTimer: { questId, startedAt: new Date().toISOString() } })
      },

      stopTimer: () => {
        const t = getState().activeTimer
        if (!t) return
        setState({ activeTimer: null })
        const seconds = Math.round((Date.now() - new Date(t.startedAt).getTime()) / 1000)
        getState().log(t.questId, seconds)
      },

      setTheme: (theme) => setState({ theme }),

      replaceData: (data) => setState({ quests: data.quests, entries: data.entries, activeTimer: null }),

      dismissCelebration: (key) => setState((s) => (s.celebration?.key === key ? { celebration: null } : {})),
    }),
    {
      name: 'arise-store',
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (s): PersistedState => ({
        quests: s.quests,
        entries: s.entries,
        activeTimer: s.activeTimer,
        theme: s.theme,
      }),
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true })
      },
    },
  ),
)

export function isBackupData(value: unknown): value is BackupData {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return v.version === 1 && Array.isArray(v.quests) && Array.isArray(v.entries)
}
