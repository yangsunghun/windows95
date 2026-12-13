import { useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { useI18n } from '../../i18n/use-i18n'
import { resolvePcCommCommand } from '../pc-comm/bbs-data'
import type { AppWindowProps } from '../types'

const COMMAND_ALIASES: Record<string, string> = {
  notepad: 'notepad',
  'notepad.exe': 'notepad',
  control: 'control-panel',
  'control.exe': 'control-panel',
  'control panel': 'control-panel',
  regional: 'regional-settings',
  'regional-settings': 'regional-settings',
  intl: 'regional-settings',
  'intl.cpl': 'regional-settings',
  computer: 'computer',
  explorer: 'computer',
  'explorer.exe': 'computer',
  recycle: 'recycle',
  help: 'help',
  winhelp: 'help',
  find: 'find',
  welcome: 'welcome',
  winmine: 'minesweeper',
  'winmine.exe': 'minesweeper',
  minesweeper: 'minesweeper',
  sol: 'solitaire',
  'sol.exe': 'solitaire',
  solitaire: 'solitaire',
  iexplore: 'internet-explorer',
  'iexplore.exe': 'internet-explorer',
  ie: 'internet-explorer',
  internet: 'internet-explorer',
  calc: 'calculator',
  'calc.exe': 'calculator',
  calculator: 'calculator',
  paint: 'paint',
  mspaint: 'paint',
  'mspaint.exe': 'paint',
  pbrush: 'paint',
  wordpad: 'wordpad',
  'wordpad.exe': 'wordpad',
  write: 'wordpad',
  'timedate.cpl': 'date-time',
  datetime: 'date-time',
  'date-time': 'date-time',
  date: 'date-time',
  time: 'date-time',
  'display.cpl': 'display-properties',
  display: 'display-properties',
  'display-properties': 'display-properties',
  desk: 'display-properties',
  'desk.cpl': 'display-properties',
  mouse: 'mouse-properties',
  'mouse-properties': 'mouse-properties',
  'main.cpl': 'mouse-properties',
  sounds: 'sounds-properties',
  'sounds-properties': 'sounds-properties',
  'mmsys.cpl': 'sounds-properties',
  system: 'system-properties',
  'system-properties': 'system-properties',
  'sysdm.cpl': 'system-properties',
  keyboard: 'keyboard-properties',
  'keyboard-properties': 'keyboard-properties',
  network: 'network-properties',
  'network-properties': 'network-properties',
  'netcpl.cpl': 'network-properties',
  printers: 'printers',
  taskbar: 'taskbar-properties',
  'taskbar-properties': 'taskbar-properties',
  cmd: 'msdos',
  'cmd.exe': 'msdos',
  command: 'msdos',
  'command.com': 'msdos',
  msdos: 'msdos',
  dos: 'msdos',
}

const FS_NODE_ALIASES: Record<string, string> = {
  readme: 'fs:c:windows:readme',
  'readme.txt': 'fs:c:windows:readme',
  '환영합니다.txt': 'fs:c:my-documents:welcome',
}

export function RunApp({ close, openApp, openFsNode, installedApps }: AppWindowProps) {
  const { t } = useI18n()
  const [command, setCommand] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = command.trim()
    if (!trimmed) return

    const normalized = trimmed.toLowerCase()
    const fsNodeId = FS_NODE_ALIASES[normalized] ?? FS_NODE_ALIASES[trimmed]
    if (fsNodeId) {
      openFsNode(fsNodeId)
      close()
      return
    }

    if (normalized.startsWith('fs:')) {
      openFsNode(trimmed)
      close()
      return
    }

    const parts = normalized.split(/\s+/)
    const pcCommService = resolvePcCommCommand(parts[0] ?? '', parts.slice(1))
    if (pcCommService) {
      openApp('msdos', { pcCommService })
      close()
      return
    }

    const aliased = COMMAND_ALIASES[normalized]
    const matched =
      aliased ??
      installedApps.find(
        (app) =>
          app.id.toLowerCase() === normalized ||
          t(app.titleKey).toLowerCase() === normalized ||
          (app.shortLabelKey && t(app.shortLabelKey).toLowerCase() === normalized),
      )?.id

    if (matched) {
      openApp(matched)
      close()
      return
    }

    setError(t('run.notFound', { name: trimmed }))
  }

  return (
    <form className="w95-run" onSubmit={handleSubmit}>
      <div className="w95-run__header">
        <img src="/icons/run.png" alt="" width={32} height={32} draggable={false} />
        <p className="w95-run__desc">{t('run.description')}</p>
      </div>

      <div className="w95-run__row">
        <label htmlFor="w95-run-input">{t('run.openLabel')}</label>
        <input
          id="w95-run-input"
          type="text"
          className="w95-input w95-bevel-in"
          value={command}
          onChange={(e) => {
            setCommand(e.target.value)
            if (error) setError(null)
          }}
          autoFocus
        />
      </div>

      <p className="w95-run__hint">{error ?? t('run.examples')}</p>

      <div className="w95-run__actions">
        <Win95Button type="submit" className="w95-btn--default" disabled={!command.trim()}>
          {t('common.ok')}
        </Win95Button>
        <Win95Button onClick={close}>{t('common.cancel')}</Win95Button>
      </div>
    </form>
  )
}
