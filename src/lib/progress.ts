import { addDays, dayKey, periodKey, startOfDay } from './dates'
import type { Entry, Quest } from './types'

/** The goal expressed in entry units (seconds for time quests). */
export function questTarget(q: Quest): number {
  if (q.kind === 'time') return q.goal * 60
  if (q.kind === 'check') return 1
  return q.goal
}

export function isCleared(q: Quest, amount: number): boolean {
  return amount >= questTarget(q)
}

/** Whether a quest existed (and was not archived) on a given day. */
export function isActiveOn(q: Quest, day: Date): boolean {
  const key = dayKey(day)
  if (dayKey(new Date(q.createdAt)) > key) return false
  if (q.archivedAt && dayKey(new Date(q.archivedAt)) <= key) return false
  return true
}

/** Sums of entry amounts keyed by `questId|periodKey`. */
export type Totals = Map<string, number>

export function buildTotals(quests: Quest[], entries: Entry[]): Totals {
  const freq = new Map(quests.map((q) => [q.id, q.frequency]))
  const totals: Totals = new Map()
  for (const e of entries) {
    const f = freq.get(e.questId)
    if (!f) continue
    const key = `${e.questId}|${periodKey(f, new Date(e.at))}`
    totals.set(key, (totals.get(key) ?? 0) + e.amount)
  }
  return totals
}

export function amountFor(totals: Totals, q: Quest, at: Date): number {
  return totals.get(`${q.id}|${periodKey(q.frequency, at)}`) ?? 0
}

export interface DaySummary {
  total: number
  cleared: number
}

/** Daily quests only: how many were active and how many were cleared that day. */
export function daySummary(quests: Quest[], totals: Totals, day: Date): DaySummary {
  let total = 0
  let cleared = 0
  for (const q of quests) {
    if (q.frequency !== 'daily' || !isActiveOn(q, day)) continue
    total += 1
    if (isCleared(q, amountFor(totals, q, day))) cleared += 1
  }
  return { total, cleared }
}

export interface Streaks {
  current: number
  best: number
}

/**
 * A day counts when every daily quest active that day was cleared. Days with no
 * daily quests neither count nor break a streak. Today only adds to the streak
 * once it is cleared; an unfinished today does not break it.
 */
export function computeStreaks(quests: Quest[], totals: Totals, today: Date): Streaks {
  const daily = quests.filter((q) => q.frequency === 'daily')
  if (daily.length === 0) return { current: 0, best: 0 }
  const first = startOfDay(new Date(Math.min(...daily.map((q) => new Date(q.createdAt).getTime()))))
  const todayKey = dayKey(today)
  let run = 0
  let best = 0
  for (let d = first; dayKey(d) <= todayKey; d = addDays(d, 1)) {
    const s = daySummary(daily, totals, d)
    if (s.total === 0) continue
    if (s.cleared === s.total) {
      run += 1
      best = Math.max(best, run)
    } else if (dayKey(d) !== todayKey) {
      run = 0
    }
  }
  return { current: run, best }
}

/** Quick-add step sizes that suit a goal: about a tenth of it, on a round number. */
export function stepsFor(goal: number): number[] {
  const nice = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000]
  const base = nice.find((n) => n >= goal / 10) ?? 1000
  const i = nice.indexOf(base)
  const picks = [nice[i - 1] ?? base / 2, base, nice[i + 1] ?? base * 2, nice[i + 2] ?? base * 5]
  return Array.from(new Set(picks.map((n) => (n < 1 ? 1 : n))))
}

export function formatAmount(q: Quest, amount: number): string {
  if (q.kind === 'check') return amount >= 1 ? 'Done' : 'Not done'
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(1)
}
