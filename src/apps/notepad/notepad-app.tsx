import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { useFs } from '../../fs/use-fs'
import { formatLocalizedDate, formatLocalizedTime } from '../../i18n/format'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

export function NotepadApp({ close, openApp, launchParams, setTitle }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { readNode, updateContent } = useFs()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const launchFileId = launchParams?.fileId
  const [fileId, setFileId] = useState<string | null>(() => {
    if (!launchFileId) return null
    const node = readNode(launchFileId)
    return node?.kind === 'text' ? node.id : null
  })
  const [text, setText] = useState(() => {
    if (launchFileId) {
      const node = readNode(launchFileId)
      if (node?.kind === 'text') return node.content
    }
    return t('notepad.defaultText')
  })
  const [prevText, setPrevText] = useState<string | null>(null)
  const [wordWrap, setWordWrap] = useState(false)
  const [findOpen, setFindOpen] = useState(false)
  const [findQuery, setFindQuery] = useState('')
  const [alertMessage, setAlertMessage] = useState<{ title: string; message: string } | null>(
    null,
  )

  const updateText = useCallback((next: string) => {
    setText((current) => {
      setPrevText(current)
      return next
    })
  }, [])

  useEffect(() => {
    if (!launchFileId) return
    const node = readNode(launchFileId)
    if (node?.kind === 'text') {
      setTitle(`${node.name} - ${t('app.notepad.short')}`)
    }
  }, [launchFileId, readNode, setTitle, t])

  const handleNew = useCallback(() => {
    updateText('')
    setFileId(null)
    setTitle(t('app.notepad.title'))
    textareaRef.current?.focus()
  }, [setTitle, t, updateText])

  const handleSaveAs = useCallback(() => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = locale === 'ko' ? '제목없음.txt' : 'untitled.txt'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }, [locale, text])

  const handleSave = useCallback(() => {
    if (fileId) {
      updateContent(fileId, text)
      return
    }
    handleSaveAs()
  }, [fileId, handleSaveAs, text, updateContent])

  const handleUndo = useCallback(() => {
    if (prevText === null) return
    const snapshot = prevText
    setPrevText(text)
    setText(snapshot)
    textareaRef.current?.focus()
  }, [prevText, text])

  const handleCopy = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    const selected = el.value.slice(el.selectionStart, el.selectionEnd)
    if (!selected) return
    void navigator.clipboard?.writeText(selected).catch(() => {})
    el.focus()
  }, [])

  const handleCut = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    const { selectionStart, selectionEnd, value } = el
    if (selectionStart === selectionEnd) return
    const selected = value.slice(selectionStart, selectionEnd)
    void navigator.clipboard?.writeText(selected).catch(() => {})
    const next = value.slice(0, selectionStart) + value.slice(selectionEnd)
    updateText(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(selectionStart, selectionStart)
    })
  }, [updateText])

  const handlePaste = useCallback(() => {
    const el = textareaRef.current
    if (!el || !navigator.clipboard?.readText) return
    void navigator.clipboard
      .readText()
      .then((clip) => {
        const start = el.selectionStart
        const end = el.selectionEnd
        const next = el.value.slice(0, start) + clip + el.value.slice(end)
        updateText(next)
        requestAnimationFrame(() => {
          el.focus()
          const caret = start + clip.length
          el.setSelectionRange(caret, caret)
        })
      })
      .catch(() => {})
  }, [updateText])

  const handleDelete = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    const { selectionStart, selectionEnd, value } = el
    if (selectionStart === selectionEnd) return
    const next = value.slice(0, selectionStart) + value.slice(selectionEnd)
    updateText(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(selectionStart, selectionStart)
    })
  }, [updateText])

  const handleSelectAll = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.focus()
    el.select()
  }, [])

  const handleInsertTimeDate = useCallback(() => {
    const el = textareaRef.current
    const now = new Date()
    const stamp = `${formatLocalizedTime(now, locale)} ${formatLocalizedDate(now, locale)}`
    if (!el) {
      updateText(`${text}${stamp}`)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const next = el.value.slice(0, start) + stamp + el.value.slice(end)
    updateText(next)
    requestAnimationFrame(() => {
      el.focus()
      const caret = start + stamp.length
      el.setSelectionRange(caret, caret)
    })
  }, [locale, text, updateText])

  const runFindNext = useCallback(
    (needleRaw?: string) => {
      const needle = (needleRaw ?? findQuery).trim()
      if (!needle) {
        setFindOpen(true)
        return
      }
      const el = textareaRef.current
      if (!el) return
      const haystack = el.value.toLowerCase()
      const target = needle.toLowerCase()
      const from = el.selectionEnd
      let index = haystack.indexOf(target, from)
      if (index === -1) {
        index = haystack.indexOf(target, 0)
      }
      if (index === -1) {
        setAlertMessage({
          title: t('app.notepad.short'),
          message: t('notepad.notFound', { text: needle }),
        })
        return
      }
      el.focus()
      el.setSelectionRange(index, index + needle.length)
    },
    [findQuery, t],
  )

  const handleFindSubmit = (event: FormEvent) => {
    event.preventDefault()
    runFindNext()
  }

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          { label: t('menu.new'), onSelect: handleNew },
          { label: t('menu.save'), shortcut: 'Ctrl+S', onSelect: handleSave },
          { label: t('menu.saveAs'), onSelect: handleSaveAs },
          { type: 'divider' },
          { label: t('menu.exit'), onSelect: close },
        ],
      },
      {
        id: 'edit',
        label: t('menu.edit'),
        items: [
          {
            label: t('menu.undo'),
            shortcut: 'Ctrl+Z',
            disabled: prevText === null,
            onSelect: handleUndo,
          },
          { type: 'divider' },
          { label: t('menu.cut'), shortcut: 'Ctrl+X', onSelect: handleCut },
          { label: t('menu.copy'), shortcut: 'Ctrl+C', onSelect: handleCopy },
          { label: t('menu.paste'), shortcut: 'Ctrl+V', onSelect: handlePaste },
          { label: t('menu.delete'), shortcut: 'Del', onSelect: handleDelete },
          { type: 'divider' },
          { label: t('menu.selectAll'), shortcut: 'Ctrl+A', onSelect: handleSelectAll },
          { label: t('menu.timeDate'), shortcut: 'F5', onSelect: handleInsertTimeDate },
          { type: 'divider' },
          {
            label: t('menu.wordWrap'),
            checked: wordWrap,
            onSelect: () => setWordWrap((w) => !w),
          },
        ],
      },
      {
        id: 'search',
        label: t('menu.search'),
        items: [
          { label: t('menu.find'), onSelect: () => setFindOpen(true) },
          { label: t('menu.findNext'), shortcut: 'F3', onSelect: () => runFindNext() },
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          { label: t('menu.helpTopics'), onSelect: () => openApp('help') },
          { type: 'divider' },
          {
            label: t('menu.aboutNotepad'),
            onSelect: () =>
              setAlertMessage({
                title: t('app.notepad.short'),
                message: t('notepad.aboutMessage'),
              }),
          },
        ],
      },
    ],
    [
      close,
      handleCopy,
      handleCut,
      handleDelete,
      handleInsertTimeDate,
      handleNew,
      handlePaste,
      handleSave,
      handleSaveAs,
      handleSelectAll,
      handleUndo,
      openApp,
      prevText,
      runFindNext,
      t,
      wordWrap,
    ],
  )

  return (
    <div className="w95-shell-app">
      <Win95Menubar menus={menus} />

      {findOpen ? (
        <form className="w95-notepad-findbar" onSubmit={handleFindSubmit}>
          <label htmlFor="w95-notepad-find">{t('notepad.findPlaceholder')}</label>
          <input
            id="w95-notepad-find"
            type="text"
            className="w95-input w95-bevel-in w95-notepad-findbar__input"
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            autoFocus
          />
          <Win95Button type="submit" className="w95-notepad-findbar__btn">
            {t('notepad.findButton')}
          </Win95Button>
          <Win95Button
            className="w95-notepad-findbar__close"
            onClick={() => setFindOpen(false)}
          >
            ×
          </Win95Button>
        </form>
      ) : null}

      <div className="w95-notepad-wrap w95-bevel-in">
        <textarea
          ref={textareaRef}
          className={`w95-notepad ${wordWrap ? 'w95-notepad--wrap' : 'w95-notepad--nowrap'}`}
          value={text}
          onChange={(e) => updateText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'F5') {
              e.preventDefault()
              handleInsertTimeDate()
            } else if (e.key === 'F3') {
              e.preventDefault()
              runFindNext()
            }
          }}
          spellCheck={false}
        />
      </div>

      {alertMessage ? (
        <Win95Alert
          title={alertMessage.title}
          message={alertMessage.message}
          type="info"
          okLabel={t('common.ok')}
          onClose={() => setAlertMessage(null)}
        />
      ) : null}
    </div>
  )
}
