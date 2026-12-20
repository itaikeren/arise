import { useMemo } from 'react'
import { buildTotals, type Totals } from '../lib/progress'
import { useStore } from '../lib/store'
import type { Quest } from '../lib/types'

/** Totals for every quest and period, recomputed only when quests or entries change. */
export function useTotals(): Totals {
  const quests = useStore((s) => s.quests)
  const entries = useStore((s) => s.entries)
  return useMemo(() => buildTotals(quests, entries), [quests, entries])
}

export function useActiveQuests(): Quest[] {
  const quests = useStore((s) => s.quests)
  return useMemo(() => quests.filter((q) => q.archivedAt === null), [quests])
}

/** Seconds the running timer adds to a quest right now (0 when it isn't running). */
export function useTimerSeconds(questId: string, now: Date): number {
  const timer = useStore((s) => s.activeTimer)
  if (!timer || timer.questId !== questId) return 0
  return Math.max(0, Math.floor((now.getTime() - new Date(timer.startedAt).getTime()) / 1000))
}
