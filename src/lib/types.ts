export type QuestKind = 'count' | 'time' | 'check'
export type Frequency = 'daily' | 'weekly'

export interface Quest {
  id: string
  name: string
  kind: QuestKind
  frequency: Frequency
  /** count: amount in `unit`; time: minutes; check: always 1 */
  goal: number
  /** Display unit for count quests ("reps", "km"). Ignored for time and check. */
  unit: string
  createdAt: string
  archivedAt: string | null
}

/** One logged action. `amount` is in the quest's unit; for time quests it is seconds. */
export interface Entry {
  id: string
  questId: string
  amount: number
  at: string
}

export interface ActiveTimer {
  questId: string
  startedAt: string
}

export type ThemeName = 'system-blue' | 'shadow-purple' | 'crimson' | 'ember-gold'

export interface QuestInput {
  name: string
  kind: QuestKind
  frequency: Frequency
  goal: number
  unit: string
}
