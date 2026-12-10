import { useState, type FormEvent } from 'react'
import { useI18n } from '../i18n/use-i18n'
import { Win95Button } from './win95-button'

type Props = {
  mode: 'shutdown' | 'msdos'
  onPowerOn: () => void
}

export function PowerScreen({ mode, onPowerOn }: Props) {
  const { locale, t } = useI18n()
  const [input, setInput] = useState('')
  const [lines, setLines] = useState<string[]>([
    'Microsoft(R) Windows 95',
    '   (C)Copyright Microsoft Corp 1981-1995.',
    '',
    locale === 'ko'
      ? "Windows 95로 돌아가려면 'win'을 입력하십시오. (도움말: help)"
      : "Type 'win' to return to Windows 95. (Type 'help' for commands)",
    '',
  ])

  const handleDosSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cmd = input.trim()
    const lower = cmd.toLowerCase()
    setInput('')

    if (lower === 'win' || lower === 'exit') {
      onPowerOn()
      return
    }
    if (lower === 'cls') {
      setLines([])
      return
    }

    const next = [...lines, `C:\\WINDOWS>${cmd}`]
    if (lower === '') {
      setLines(next)
      return
    }
    if (lower === 'ver') {
      next.push('', 'Windows 95. [Version 4.00.950]', '')
    } else if (lower === 'dir') {
      next.push(
        '',
        ' Volume in drive C is WIN95',
        ' Directory of C:\\WINDOWS',
        '',
        'COMMAND  COM        92,870  07-11-95  9:50a',
        'EXPLORER EXE       204,288  07-11-95  9:50a',
        'NOTEPAD  EXE        34,304  07-11-95  9:50a',
        'WINMINE  EXE        27,776  07-11-95  9:50a',
        '        4 file(s)        359,238 bytes',
        '',
      )
    } else if (lower === 'help') {
      next.push(
        '',
        'Available commands: WIN, EXIT, DIR, VER, CLS, HELP',
        '',
      )
    } else {
      next.push(`Bad command or file name - "${cmd}"`, '')
    }
    setLines(next)
  }

  if (mode === 'msdos') {
    return (
      <div className="w95-power-screen w95-power-screen--dos">
        <div className="w95-dos-full">
          <div className="w95-dos-full__output">
            {lines.map((line, i) => (
              <div key={i}>{line || '\u00a0'}</div>
            ))}
          </div>
          <form className="w95-dos-full__prompt" onSubmit={handleDosSubmit}>
            <span>C:\WINDOWS&gt;</span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoFocus
              spellCheck={false}
              aria-label="MS-DOS command"
            />
          </form>
        </div>
        <div className="w95-power-screen__footer">
          <Win95Button onClick={onPowerOn}>{t('shutdown.returnToWindows')}</Win95Button>
        </div>
      </div>
    )
  }

  return (
    <div className="w95-power-screen">
      <div className="w95-power-screen__safe">{t('shell.shutDownMessage')}</div>
      <div className="w95-power-screen__footer">
        <Win95Button onClick={onPowerOn}>{t('shutdown.powerOn')}</Win95Button>
      </div>
    </div>
  )
}
