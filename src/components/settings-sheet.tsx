import { Dialog } from '@base-ui/react/dialog'
import { useRef, useState } from 'react'
import { useAppUpdate } from '../lib/app-update'
import { dayKey } from '../lib/dates'
import { isBackupData, useStore, type BackupData } from '../lib/store'
import { GitHubIcon } from './icons'

const REPO_URL = 'https://github.com/itaikeren/arise'

interface SettingsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SettingsSheet({ open, onOpenChange }: SettingsSheetProps) {
  const replaceData = useStore((s) => s.replaceData)
  const updateReady = useAppUpdate((s) => s.ready)
  const fileRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')

  async function exportData() {
    const { quests, entries } = useStore.getState()
    const data: BackupData = { version: 1, quests, entries }
    const file = new File([JSON.stringify(data, null, 2)], `arise-backup-${dayKey(new Date())}.json`, {
      type: 'application/json',
    })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Arise backup' })
        setStatus('Backup ready.')
      } catch {
        // The share sheet was dismissed; nothing to report.
      }
      return
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    URL.revokeObjectURL(url)
    setStatus('Backup downloaded.')
  }

  async function importData(file: File) {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isBackupData(parsed)) {
        setStatus('That file isn’t an Arise backup.')
        return
      }
      if (!window.confirm('Replace all quests and history on this phone with this backup?')) return
      replaceData(parsed)
      setStatus(`Restored ${parsed.quests.length} quests.`)
    } catch {
      setStatus('Couldn’t read that file.')
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Backdrop className="backdrop" />
        <Dialog.Popup className="sheet">
          <span className="sheet-grip" aria-hidden="true" />
          <Dialog.Title className="title" style={{ fontSize: 22 }}>
            Settings
          </Dialog.Title>

          <div className="field">
            <span className="label">Backup</span>
            <div className="backup-row">
              <button type="button" onClick={exportData}>
                Export
              </button>
              <button type="button" onClick={() => fileRef.current?.click()}>
                Import
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void importData(f)
                e.target.value = ''
              }}
            />
            <span className="caption" role="status">
              {status || 'Everything is stored only on this phone. Export now and then to keep a copy.'}
            </span>
          </div>

          <div className="about">
            {updateReady && (
              <button type="button" className="update-btn" onClick={() => window.location.reload()}>
                Update ready · Restart
              </button>
            )}
            <a className="repo-link" href={REPO_URL} target="_blank" rel="noreferrer">
              <GitHubIcon size={18} />
              View on GitHub
            </a>
            <span className="caption">Version {__APP_VERSION__}</span>
          </div>

          <Dialog.Close className="btn-primary" style={{ background: 'var(--s2)', color: 'var(--tx)' }}>
            Done
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
