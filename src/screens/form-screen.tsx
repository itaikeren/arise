import { AlertDialog } from '@base-ui/react/alert-dialog'
import { NumberField } from '@base-ui/react/number-field'
import { Toggle } from '@base-ui/react/toggle'
import { ToggleGroup } from '@base-ui/react/toggle-group'
import { AnimatePresence, motion } from 'motion/react'
import { useState, type ComponentType, type FocusEvent, type MouseEvent } from 'react'
import { ArrowRightIcon, CheckBoxIcon, ClockIcon, CloseIcon, CountIcon, MinusIcon, PlusIcon } from '../components/icons'
import { spring } from '../components/motion-presets'
import { QuestCard } from '../components/quest-card'
import { SwipeBack } from '../components/swipe-back'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import type { Frequency, Quest, QuestKind } from '../lib/types'

const kinds: { id: QuestKind; label: string; hint: string; Icon: ComponentType<{ size?: number }> }[] = [
  { id: 'count', label: 'Count', hint: 'Reps, pages, km', Icon: CountIcon },
  { id: 'time', label: 'Time', hint: 'Minutes', Icon: ClockIcon },
  { id: 'check', label: 'Check', hint: 'Done or not', Icon: CheckBoxIcon },
]

/**
 * Select the whole value when a field is tapped, so typing replaces it. The tap's
 * own mouseup would clear the selection, so that one mouseup is cancelled.
 */
const selectAllProps = {
  onFocus: (e: FocusEvent<HTMLInputElement>) => {
    e.currentTarget.select()
    e.currentTarget.dataset.justFocused = '1'
  },
  onMouseUp: (e: MouseEvent<HTMLInputElement>) => {
    if (e.currentTarget.dataset.justFocused) {
      e.preventDefault()
      delete e.currentTarget.dataset.justFocused
    }
  },
}

const isKind = (v: string | undefined): v is QuestKind => kinds.some((k) => k.id === v)
const isFrequency = (v: string | undefined): v is Frequency => v === 'daily' || v === 'weekly'

export function FormScreen({ questId }: { questId: string | null }) {
  const existing = useStore((s) => (questId ? s.quests.find((q) => q.id === questId) : undefined))
  const addQuest = useStore((s) => s.addQuest)
  const updateQuest = useStore((s) => s.updateQuest)
  const archiveQuest = useStore((s) => s.archiveQuest)
  const back = useNav((s) => s.back)
  const tab = useNav((s) => s.tab)

  const [name, setName] = useState(existing?.name ?? '')
  const [kind, setKind] = useState<QuestKind>(existing?.kind ?? 'count')
  const [frequency, setFrequency] = useState<Frequency>(existing?.frequency ?? 'daily')
  const [countGoal, setCountGoal] = useState(existing?.kind === 'count' ? existing.goal : 100)
  const [minutes, setMinutes] = useState(existing?.kind === 'time' ? existing.goal : 10)
  const [unit, setUnit] = useState(existing?.kind === 'count' ? existing.unit : 'reps')
  const [draftCreatedAt] = useState(() => new Date().toISOString())

  const goal = kind === 'time' ? minutes : kind === 'check' ? 1 : countGoal
  const setGoal = kind === 'time' ? setMinutes : setCountGoal
  const step = goal >= 20 ? 5 : 1
  const canSave = name.trim().length > 0 && goal > 0

  // Any edit turns off swipe-back, so a stray swipe can't throw it away.
  const current = JSON.stringify([name, kind, frequency, countGoal, minutes, unit])
  const [initial] = useState(current)
  const dirty = current !== initial

  const draft: Quest = {
    id: existing?.id ?? 'draft',
    name: name.trim(),
    kind,
    frequency,
    goal,
    unit: unit.trim() || 'reps',
    createdAt: existing?.createdAt ?? draftCreatedAt,
    archivedAt: null,
  }

  const save = () => {
    if (!canSave) return
    const input = { name: draft.name, kind, frequency, goal, unit: draft.unit }
    if (existing) updateQuest(existing.id, input)
    else addQuest(input)
    back()
  }

  return (
    <SwipeBack enabled={!dirty}>
      <div className="screen plain" style={{ gap: 22 }}>
        <div className="topbar">
          <button type="button" className="icon-btn" aria-label="Close" onClick={back}>
            <CloseIcon size={18} />
          </button>
          <span className="sys">{existing ? 'Edit quest' : 'New quest'}</span>
          <span />
        </div>

        <label className="field" style={{ gap: 6 }}>
          <span className="label">What’s the quest?</span>
          <input
            className="name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Quest name"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={40}
          />
        </label>

        <div className="field">
          <span className="label">Track it by</span>
          <ToggleGroup
            className="type-grid"
            value={[kind]}
            onValueChange={(v) => {
              if (isKind(v[0])) setKind(v[0])
            }}
          >
            {kinds.map(({ id, label, hint, Icon }) => (
              <Toggle key={id} value={id} className="type-card">
                <Icon size={22} />
                <span>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </span>
              </Toggle>
            ))}
          </ToggleGroup>
        </div>

        <AnimatePresence initial={false} mode="popLayout">
          {kind !== 'check' && (
            <motion.div
              key={`goal-${kind}`}
              className="field"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={spring}
            >
              <span className="label">Goal</span>
              <NumberField.Root value={goal} onValueChange={(v) => setGoal(v ?? 1)} min={1} max={100000} step={step}>
                <NumberField.Group className="stepper">
                  <NumberField.Decrement className="stepper-btn" aria-label="Decrease goal">
                    <MinusIcon size={18} />
                  </NumberField.Decrement>
                  <div className="stepper-mid">
                    <NumberField.Input aria-label="Goal" {...selectAllProps} />
                    {kind === 'time' ? (
                      <span className="caption" style={{ fontSize: 16 }}>
                        min
                      </span>
                    ) : (
                      <input className="unit-input" value={unit} onChange={(e) => setUnit(e.target.value)} {...selectAllProps} aria-label="Unit" maxLength={10} />
                    )}
                  </div>
                  <NumberField.Increment className="stepper-btn" aria-label="Increase goal">
                    <PlusIcon size={18} />
                  </NumberField.Increment>
                </NumberField.Group>
              </NumberField.Root>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div className="field" layout="position" transition={spring}>
          <span className="label">Repeats</span>
          <ToggleGroup
            className="segmented"
            value={[frequency]}
            onValueChange={(v) => {
              if (isFrequency(v[0])) setFrequency(v[0])
            }}
          >
            {(['daily', 'weekly'] as const).map((f) => (
              <Toggle key={f} value={f}>
                {frequency === f && <motion.span layoutId="repeat-pill" className="segmented-pill" transition={spring} />}
                <span>{f === 'daily' ? 'Daily' : 'Weekly'}</span>
              </Toggle>
            ))}
          </ToggleGroup>
          <span className="caption">{frequency === 'daily' ? 'Resets every day at midnight.' : 'Resets every Sunday.'}</span>
        </motion.div>

        <motion.div className="field" layout="position" transition={spring} style={{ marginTop: 'auto' }}>
          <span className="label">How it’ll look on Today</span>
          <QuestCard quest={draft} amount={0} preview />
        </motion.div>

        <motion.div layout="position" transition={spring} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" className="btn-primary" disabled={!canSave} onClick={save}>
            {existing ? 'Save changes' : 'Accept quest'}
            {!existing && <ArrowRightIcon size={18} />}
          </button>

          {existing && (
            <AlertDialog.Root>
              <AlertDialog.Trigger className="danger-btn">Delete quest</AlertDialog.Trigger>
              <AlertDialog.Portal>
                <AlertDialog.Backdrop className="backdrop" />
                <AlertDialog.Popup className="alert win">
                  <AlertDialog.Title className="title" style={{ fontSize: 20 }}>
                    Delete “{existing.name}”?
                  </AlertDialog.Title>
                  <AlertDialog.Description className="caption" style={{ fontSize: 14, lineHeight: 1.5 }}>
                    It disappears from Today. Days you already logged stay in your history.
                  </AlertDialog.Description>
                  <div className="alert-actions">
                    <AlertDialog.Close style={{ background: 'var(--s2)' }}>Cancel</AlertDialog.Close>
                    <button
                      type="button"
                      style={{ background: 'var(--danger)', color: 'oklch(0.18 0.03 25)' }}
                      onClick={() => {
                        archiveQuest(existing.id)
                        tab('today')
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </AlertDialog.Popup>
              </AlertDialog.Portal>
            </AlertDialog.Root>
          )}
        </motion.div>
      </div>
    </SwipeBack>
  )
}
