import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95FileDialog, type FileDialogFilter } from '../../components/win95-file-dialog'
import { FS_FOLDER_ID } from '../../fs'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { useFs } from '../../fs/use-fs'
import { formatLocalizedDate, formatLocalizedTime } from '../../i18n/format'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

export function NotepadApp({ close, openApp, launchParams, setTitle }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { readNode, updateContent, createFile } = useFs()
  const [fileDialog, setFileDialog] = useState<'open' | 'save-as' | null>(null)
  const textFilters: FileDialogFilter[] = [
    { labelKey: 'fileDialog.filterText', extensions: ['txt'] },
  ]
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

  const loadedLaunchIdRef = useRef<string | null>(null)
  useEffect(() => {
    if (!launchFileId || loadedLaunchIdRef.current === launchFileId) return
    const node = readNode(launchFileId)
    if (node?.kind === 'text') {
      loadedLaunchIdRef.current = launchFileId
      setTitle(`${node.name} - ${t('app.notepad.short')}`)
    }
  }, [launchFileId, readNode, setTitle, t])

  const handleNew = useCallback(() => {
    updateText('')
    setFileId(null)
    setTitle(t('app.notepad.title'))
    textareaRef.current?.focus()
  }, [setTitle, t, updateText])

  const handleOpenDialog = useCallback(() => setFileDialog('open'), [])
  const handleSaveAsDialog = useCallback(() => setFileDialog('save-as'), [])

  const loadFromNode = useCallback(
    (nodeId: string) => {
      const node = readNode(nodeId)
      if (!node || node.kind !== 'text') return
      setFileId(node.id)
      setText(node.content)
      setTitle(`${node.name} - ${t('app.notepad.short')}`)
    },
    [readNode, setTitle, t],
  )

  const handleSave = useCallback(() => {
    if (fileId) {
      updateContent(fileId, text)
      return
    }
    handleSaveAsDialog()
  }, [fileId, handleSaveAsDialog, text, updateContent])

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
          { label: t('menu.open'), onSelect: handleOpenDialog },
          { label: t('menu.save'), shortcut: 'Ctrl+S', onSelect: handleSave },
          { label: t('menu.saveAs'), onSelect: handleSaveAsDialog },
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
      handleOpenDialog,
      handlePaste,
      handleSave,
      handleSaveAsDialog,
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
            } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
              e.preventDefault()
              handleSave()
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

      <Win95FileDialog
        open={fileDialog === 'open'}
        mode="open"
        title={t('fileDialog.openTitle')}
        initialFolderId={FS_FOLDER_ID.MY_DOCUMENTS}
        filters={textFilters}
        onCancel={() => setFileDialog(null)}
        onOpen={(nodeId) => {
          loadFromNode(nodeId)
          setFileDialog(null)
        }}
        onSave={() => {}}
      />

      <Win95FileDialog
        open={fileDialog === 'save-as'}
        mode="save"
        title={t('fileDialog.saveTitle')}
        initialFolderId={FS_FOLDER_ID.MY_DOCUMENTS}
        defaultFileName={locale === 'ko' ? '제목없음.txt' : 'Untitled.txt'}
        filters={textFilters}
        onCancel={() => setFileDialog(null)}
        onOpen={() => {}}
        onSave={(folderId, name) => {
          const node = createFile({
            parentId: folderId,
            name,
            kind: 'text',
            content: text,
          })
          if (node) {
            setFileId(node.id)
            setTitle(`${node.name} - ${t('app.notepad.short')}`)
          }
          setFileDialog(null)
        }}
      />
    </div>
  )
}
