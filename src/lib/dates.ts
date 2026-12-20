import type { Frequency } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

/** Weeks start on Sunday. */
export function startOfWeek(d: Date): Date {
  return addDays(startOfDay(d), -d.getDay())
}

export function periodKey(frequency: Frequency, d: Date): string {
  return frequency === 'daily' ? dayKey(d) : `w${dayKey(startOfWeek(d))}`
}

export function isSameDay(a: Date, b: Date): boolean {
  return dayKey(a) === dayKey(b)
}

const longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long' })
const monthYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
const weekdayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' })
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const clockTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

export const formatLongDate = (d: Date) => longDate.format(d)
export const formatWeekday = (d: Date) => weekdayName.format(d)
export const formatShortDate = (d: Date) => shortDate.format(d)
export const formatClock = (d: Date) => clockTime.format(d)
export const formatMonth = (d: Date, withYear: boolean) => (withYear ? monthYear : monthName).format(d)

/** Seconds as m:ss (or h:mm:ss past an hour). */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}
