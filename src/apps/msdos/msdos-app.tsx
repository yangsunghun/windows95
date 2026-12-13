import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Win95Select, type Win95SelectOption } from '../../components/win95-select'
import { FS_FOLDER_ID, formatPathLabel } from '../../fs'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import { getServiceById, type PcCommServiceId } from '../pc-comm/bbs-data'
import { PcCommTerminal } from '../pc-comm/pc-comm-terminal'
import type { AppWindowProps } from '../types'
import {
  DEFAULT_DOS_COLORS,
  autocompleteDosInput,
  executeDosCommand,
  type DosColorTheme,
} from './dos-engine'

type FontSizeOption = '12' | '14' | '16' | '24'

const FONT_OPTIONS: readonly Win95SelectOption<FontSizeOption>[] = [
  { value: '12', label: '6 × 12' },
  { value: '14', label: '7 × 14' },
  { value: '16', label: '8 × 16' },
  { value: '24', label: '12 × 24' },
]

export function MsDosApp({
  close,
  openApp,
  openFsNode,
  setTitle,
  resize,
  launchParams,
}: AppWindowProps) {
  const { locale, t } = useI18n()
  const fs = useFs()

  const initialCwd =
    launchParams?.folderId && fs.nodes[launchParams.folderId]?.kind === 'folder'
      ? launchParams.folderId
      : FS_FOLDER_ID.WINDOWS

  const [cwdId, setCwdId] = useState<string>(initialCwd)
  const [colors, setColors] = useState<DosColorTheme>(DEFAULT_DOS_COLORS)
  const [fontSize, setFontSize] = useState<FontSizeOption>('16')
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [historyCursor, setHistoryCursor] = useState<number | null>(null)
  const [activePcComm, setActivePcComm] = useState<PcCommServiceId | null>(
    () => launchParams?.pcCommService ?? null,
  )
  const [lines, setLines] = useState<string[]>(() => [
    'Microsoft(R) Windows 95',
    '   (C)Copyright Microsoft Corp 1981-1995.',
    '',
  ])

  const screenRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const promptPrefix = `${formatPathLabel(cwdId, fs.nodes)}>`

  useEffect(() => {
    if (activePcComm) {
      const svc = getServiceById(activePcComm)
      setTitle(`${svc.name} - 이야기 7.3 (MS-DOS)`)
      resize(680, 480)
    } else {
      setTitle(t('app.msdos.title'))
    }
  }, [activePcComm, resize, setTitle, t])

  useEffect(() => {
    const el = screenRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [lines])

  const focusInput = useCallback(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const raw = input
    const trimmed = raw.trim()

    if (trimmed) {
      setHistory((prev) => [...prev, trimmed])
    }
    setHistoryCursor(null)
    setInput('')

    const result = executeDosCommand(raw, {
      cwdId,
      fs,
      locale,
      openApp,
      close,
    })

    if (result.nextCwdId) {
      setCwdId(result.nextCwdId)
    }
    if (result.nextColors) {
      setColors(result.nextColors)
    }
    if (result.clearScreen) {
      setLines([])
      return
    }

    setLines((prev) => [...prev, `${promptPrefix}${raw}`, ...result.output])

    if (result.enterPcComm) {
      setActivePcComm(result.enterPcComm)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.ctrlKey && event.key.toLowerCase() === 'c') {
      event.preventDefault()
      setLines((prev) => [...prev, `${promptPrefix}${input}^C`, ''])
      setInput('')
      setHistoryCursor(null)
      return
    }

    if (event.ctrlKey && event.key.toLowerCase() === 'l') {
      event.preventDefault()
      setLines([])
      return
    }

    if (event.key === 'Tab') {
      event.preventDefault()
      setInput((prev) => autocompleteDosInput(prev, cwdId, fs))
      return
    }

    if (event.key === 'ArrowUp') {
      if (history.length === 0) return
      event.preventDefault()
      const nextIdx =
        historyCursor === null ? history.length - 1 : Math.max(0, historyCursor - 1)
      setHistoryCursor(nextIdx)
      setInput(history[nextIdx])
      return
    }

    if (event.key === 'ArrowDown') {
      if (historyCursor === null) return
      event.preventDefault()
      if (historyCursor >= history.length - 1) {
        setHistoryCursor(null)
        setInput('')
      } else {
        const nextIdx = historyCursor + 1
        setHistoryCursor(nextIdx)
        setInput(history[nextIdx])
      }
    }
  }

  const handleCopyAll = () => {
    const selection = window.getSelection()?.toString()
    const text = selection || lines.join('\n')
    void navigator.clipboard?.writeText(text).catch(() => {})
    focusInput()
  }

  const handlePaste = () => {
    if (!navigator.clipboard?.readText) return
    void navigator.clipboard
      .readText()
      .then((clip) => {
        const firstLine = clip.split(/\r?\n/)[0] ?? ''
        setInput((prev) => prev + firstLine)
        focusInput()
      })
      .catch(() => {})
  }

  if (activePcComm) {
    return (
      <div className="w95-shell-app w95-dos-app">
        <PcCommTerminal
          initialService={activePcComm}
          onServiceChange={(svcId) => {
            const svc = getServiceById(svcId)
            setTitle(`${svc.name} - 이야기 7.3 (MS-DOS)`)
          }}
          openFsNode={openFsNode}
          onExit={(summary) => {
            setActivePcComm(null)
            setLines((prev) => [...prev, summary, ''])
            window.setTimeout(() => focusInput(), 20)
          }}
        />
      </div>
    )
  }

  return (
    <div className="w95-shell-app w95-dos-app">
      <div className="w95-dos-toolbar">
        <Win95Select
          aria-label={t('msdos.fontSize')}
          value={fontSize}
          options={FONT_OPTIONS}
          width={86}
          onChange={(next) => {
            setFontSize(next)
            focusInput()
          }}
        />
        <span className="w95-dos-toolbar__sep" aria-hidden="true" />
        <button
          type="button"
          className="w95-dos-toolbtn w95-bevel-out"
          title={t('menu.copy')}
          onClick={handleCopyAll}
        >
          {t('menu.copy')}
        </button>
        <button
          type="button"
          className="w95-dos-toolbtn w95-bevel-out"
          title={t('menu.paste')}
          onClick={handlePaste}
        >
          {t('menu.paste')}
        </button>
        <button
          type="button"
          className="w95-dos-toolbtn w95-bevel-out"
          title={t('msdos.clear')}
          onClick={() => {
            setLines([])
            focusInput()
          }}
        >
          CLS
        </button>
        <button
          type="button"
          className="w95-dos-toolbtn w95-bevel-out"
          title={t('msdos.help')}
          onClick={() => {
            const res = executeDosCommand('help', { cwdId, fs, locale, openApp, close })
            setLines((prev) => [...prev, `${promptPrefix}help`, ...res.output])
            focusInput()
          }}
        >
          ?
        </button>
      </div>

      <div
        ref={screenRef}
        className="w95-dos-screen w95-bevel-in"
        style={{
          backgroundColor: colors.bg,
          color: colors.fg,
          fontSize: `${fontSize}px`,
        }}
        onClick={(e) => {
          if (
            (e.target as HTMLElement).tagName !== 'INPUT' &&
            !window.getSelection()?.toString()
          ) {
            focusInput()
          }
        }}
        role="presentation"
      >
        <div className="w95-dos-output">
          {lines.map((line, idx) => (
            <div key={idx} className="w95-dos-line">
              {line || '\u00a0'}
            </div>
          ))}
        </div>

        <form className="w95-dos-prompt-row" onSubmit={handleSubmit}>
          <span className="w95-dos-prompt-label">{promptPrefix}</span>
          <input
            ref={inputRef}
            type="text"
            className="w95-dos-input"
            style={{ color: colors.fg }}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setHistoryCursor(null)
            }}
            onKeyDown={handleKeyDown}
            autoFocus
            spellCheck={false}
            autoComplete="off"
            aria-label={t('app.msdos.title')}
          />
        </form>
      </div>
    </div>
  )
}
