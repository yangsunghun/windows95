import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95Select } from '../../components/win95-select'
import { Win95FileDialog, type FileDialogFilter } from '../../components/win95-file-dialog'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { FS_FOLDER_ID } from '../../fs'
import { formatLocalizedDate, formatLocalizedTime } from '../../i18n/format'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'
import {
  AlignGlyph,
  BoldGlyph,
  BulletListGlyph,
  ColorGlyph,
  CopyGlyph,
  CutGlyph,
  DateTimeGlyph,
  ItalicGlyph,
  NewDocGlyph,
  OpenDocGlyph,
  PasteGlyph,
  PrintGlyph,
  SaveGlyph,
  UnderlineGlyph,
  UndoGlyph,
} from './toolbar-icons'

interface BitmapFontOption {
  family: string
  labelKo: string
  labelEn: string
}

const BITMAP_FONTS: readonly BitmapFontOption[] = [
  { family: 'Limgul12', labelKo: '굴림', labelEn: 'Gulim' },
  { family: 'LimgulMono12', labelKo: '굴림체', labelEn: 'GulimChe' },
  { family: 'Umdot12', labelKo: '돋움', labelEn: 'Dotum' },
  { family: 'UmdotMono12', labelKo: '돋움체', labelEn: 'DotumChe' },
  { family: 'Tangba12', labelKo: '바탕', labelEn: 'Batang' },
  { family: 'TangbaMono12', labelKo: '바탕체', labelEn: 'BatangChe' },
  { family: 'Suhgung12', labelKo: '궁서', labelEn: 'Gungsuh' },
  { family: 'SuhgungMono12', labelKo: '궁서체', labelEn: 'GungsuhChe' },
  { family: 'MGalmuri12', labelKo: 'M갈무리', labelEn: 'MGalmuri' },
  { family: 'GullinGalmuri12', labelKo: '굴린갈무리', labelEn: 'GullinGalmuri' },
  { family: 'DungeunGalmuri12', labelKo: '둥근갈무리', labelEn: 'DungeunGalmuri' },
]

const FONT_SIZES = ['12', '14', '16', '18', '24', '36'] as const

const TEXT_COLORS = [
  '#000000',
  '#800000',
  '#008000',
  '#808000',
  '#000080',
  '#800080',
  '#008080',
  '#808080',
  '#ff0000',
  '#0000ff',
] as const

export function WordpadApp({ close, openApp, launchParams, setTitle }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { readNode, updateContent, createFile } = useFs()
  const launchFileId = launchParams?.fileId
  const [fileDialog, setFileDialog] = useState<'open' | 'save-as' | null>(null)
  const htmlFilters: FileDialogFilter[] = [
    { labelKey: 'fileDialog.filterHtml', extensions: ['wri', 'html', 'htm'] },
  ]
  const [fileId, setFileId] = useState<string | null>(() => {
    if (!launchFileId) return null
    const node = readNode(launchFileId)
    return node?.kind === 'rtf-html' || node?.kind === 'text' ? node.id : null
  })
  const editorRef = useRef<HTMLDivElement>(null)
  const savedRangeRef = useRef<Range | null>(null)

  const [defaultFontFamily, setDefaultFontFamily] = useState<string>('Limgul12')
  const [defaultFontSizePx, setDefaultFontSizePx] = useState<string>('12')
  const [fontFamily, setFontFamily] = useState<string>('Limgul12')
  const [fontSizePx, setFontSizePx] = useState<string>('12')
  const [textColor, setTextColor] = useState<string>('#000000')
  const [colorMenuOpen, setColorMenuOpen] = useState(false)

  const [fmtState, setFmtState] = useState({
    bold: false,
    italic: false,
    underline: false,
    align: 'left' as 'left' | 'center' | 'right',
    bullet: false,
  })

  const [showToolbar, setShowToolbar] = useState(true)
  const [showFormatBar, setShowFormatBar] = useState(true)
  const [showRuler, setShowRuler] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [showAbout, setShowAbout] = useState(false)

  const saveSelection = useCallback(() => {
    const editor = editorRef.current
    const selection = window.getSelection()
    if (!editor || !selection || selection.rangeCount === 0) return
    const range = selection.getRangeAt(0)
    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange()
    }
  }, [])

  const restoreSelection = useCallback(() => {
    const editor = editorRef.current
    if (!editor) return null
    editor.focus()
    const selection = window.getSelection()
    if (!selection) return null
    if (savedRangeRef.current && editor.contains(savedRangeRef.current.commonAncestorContainer)) {
      selection.removeAllRanges()
      selection.addRange(savedRangeRef.current)
    }
    return selection
  }, [])

  const refreshFormatState = useCallback(() => {
    saveSelection()
    try {
      const bold = document.queryCommandState('bold')
      const italic = document.queryCommandState('italic')
      const underline = document.queryCommandState('underline')
      const bullet = document.queryCommandState('insertUnorderedList')
      const align = document.queryCommandState('justifyCenter')
        ? 'center'
        : document.queryCommandState('justifyRight')
          ? 'right'
          : 'left'
      setFmtState({ bold, italic, underline, align, bullet })

      const editor = editorRef.current
      const selection = window.getSelection()
      let detectedFamily = ''
      let detectedSize = ''

      if (editor && selection && selection.anchorNode && editor.contains(selection.anchorNode)) {
        const anchorEl =
          selection.anchorNode.nodeType === Node.ELEMENT_NODE
            ? (selection.anchorNode as HTMLElement)
            : selection.anchorNode.parentElement
        if (anchorEl) {
          const computed = window.getComputedStyle(anchorEl)
          detectedFamily = computed.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '')
          const px = Math.round(parseFloat(computed.fontSize))
          if (FONT_SIZES.includes(String(px) as (typeof FONT_SIZES)[number])) {
            detectedSize = String(px)
          }
        }
      }

      if (!detectedFamily) {
        detectedFamily = document
          .queryCommandValue('fontName')
          .split(',')[0]
          .trim()
          .replace(/^["']|["']$/g, '')
      }

      const matched = BITMAP_FONTS.find(
        (item) => item.family.toLowerCase() === detectedFamily.toLowerCase(),
      )
      if (matched) {
        setFontFamily(matched.family)
      }
      if (detectedSize) {
        setFontSizePx(detectedSize)
      }
    } catch {
      // ignore unsupported queryCommandState calls
    }
  }, [saveSelection])

  useEffect(() => {
    const handleSelectionChange = () => {
      saveSelection()
    }
    document.addEventListener('selectionchange', handleSelectionChange)
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange)
    }
  }, [saveSelection])

  const execCmd = useCallback(
    (command: string, value?: string) => {
      restoreSelection()
      document.execCommand(command, false, value)
      refreshFormatState()
    },
    [refreshFormatState, restoreSelection],
  )

  const insertStyledCaretSpan = useCallback(
    (styles: Partial<CSSStyleDeclaration>) => {
      const selection = window.getSelection()
      const editor = editorRef.current
      if (!editor || !selection) return

      let range: Range
      if (selection.rangeCount > 0 && editor.contains(selection.getRangeAt(0).commonAncestorContainer)) {
        range = selection.getRangeAt(0)
      } else {
        range = document.createRange()
        range.selectNodeContents(editor)
        range.collapse(false)
      }

      const span = document.createElement('span')
      Object.assign(span.style, styles)
      const zwsp = document.createTextNode('\u200b')
      span.appendChild(zwsp)
      range.insertNode(span)

      const nextRange = document.createRange()
      nextRange.setStart(zwsp, 1)
      nextRange.collapse(true)
      selection.removeAllRanges()
      selection.addRange(nextRange)
      savedRangeRef.current = nextRange.cloneRange()
    },
    [],
  )

  const applyFontFamily = useCallback(
    (nextFamily: string) => {
      setFontFamily(nextFamily)
      const editor = editorRef.current
      const selection = restoreSelection()
      const hasRangeSelection =
        selection !== null && selection.rangeCount > 0 && !selection.isCollapsed
      const isEditorEmpty = !editor || editor.textContent.replace(/\u200b/g, '').trim().length === 0

      if (hasRangeSelection) {
        document.execCommand('fontName', false, nextFamily)
      } else if (isEditorEmpty) {
        setDefaultFontFamily(nextFamily)
        if (editor) editor.style.fontFamily = `"${nextFamily}", sans-serif`
      } else {
        insertStyledCaretSpan({ fontFamily: `"${nextFamily}", sans-serif` })
      }
      refreshFormatState()
    },
    [insertStyledCaretSpan, refreshFormatState, restoreSelection],
  )

  const applyFontSize = useCallback(
    (nextPx: string) => {
      setFontSizePx(nextPx)
      const editor = editorRef.current
      const selection = restoreSelection()
      const hasRangeSelection =
        selection !== null && selection.rangeCount > 0 && !selection.isCollapsed
      const isEditorEmpty = !editor || editor.textContent.replace(/\u200b/g, '').trim().length === 0

      if (editor && hasRangeSelection) {
        document.execCommand('fontSize', false, '7')
        const fonts = editor.querySelectorAll('font[size="7"]')
        fonts.forEach((node) => {
          const span = document.createElement('span')
          span.style.fontSize = `${nextPx}px`
          while (node.firstChild) {
            span.appendChild(node.firstChild)
          }
          node.replaceWith(span)
        })
      } else if (isEditorEmpty) {
        setDefaultFontSizePx(nextPx)
        if (editor) editor.style.fontSize = `${nextPx}px`
      } else {
        insertStyledCaretSpan({ fontSize: `${nextPx}px` })
      }
      refreshFormatState()
    },
    [insertStyledCaretSpan, refreshFormatState, restoreSelection],
  )

  const loadedLaunchIdRef = useRef<string | null>(null)
  useEffect(() => {
    if (!launchFileId || loadedLaunchIdRef.current === launchFileId) return
    const node = readNode(launchFileId)
    const el = editorRef.current
    if (!node || !el) return
    loadedLaunchIdRef.current = launchFileId
    if (node.kind === 'rtf-html') {
      el.innerHTML = node.content
    } else if (node.kind === 'text') {
      el.textContent = node.content
    }
    setTitle(`${node.name} - ${t('app.wordpad.short')}`)
    refreshFormatState()
  }, [launchFileId, readNode, refreshFormatState, setTitle, t])

  const handleNew = useCallback(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = ''
      editorRef.current.focus()
    }
    setFileId(null)
    setTitle(t('app.wordpad.title'))
    refreshFormatState()
  }, [refreshFormatState, setTitle, t])

  const handleOpenDialog = useCallback(() => setFileDialog('open'), [])
  const handleSaveAsDialog = useCallback(() => setFileDialog('save-as'), [])

  const loadFromNode = useCallback(
    (nodeId: string) => {
      const node = readNode(nodeId)
      const el = editorRef.current
      if (!node || !el || node.kind === 'folder') return
      if (node.kind === 'rtf-html') el.innerHTML = node.content
      else if (node.kind === 'text') el.textContent = node.content
      setFileId(node.id)
      setTitle(`${node.name} - ${t('app.wordpad.short')}`)
      refreshFormatState()
    },
    [readNode, refreshFormatState, setTitle, t],
  )

  const handleSave = useCallback(() => {
    const htmlBody = editorRef.current?.innerHTML ?? ''
    if (fileId) {
      updateContent(fileId, htmlBody)
      return
    }
    handleSaveAsDialog()
  }, [fileId, handleSaveAsDialog, updateContent])

  const handleInsertDateTime = useCallback(() => {
    const now = new Date()
    const stamp = `${formatLocalizedDate(now, locale)} ${formatLocalizedTime(now, locale)}`
    execCmd('insertText', stamp)
  }, [execCmd, locale])

  const handlePaste = useCallback(() => {
    if (!navigator.clipboard?.readText) return
    void navigator.clipboard
      .readText()
      .then((clip) => execCmd('insertText', clip))
      .catch(() => {})
  }, [execCmd])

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
          { label: t('wordpad.print'), onSelect: () => window.print() },
          { type: 'divider' },
          { label: t('menu.exit'), onSelect: close },
        ],
      },
      {
        id: 'edit',
        label: t('menu.edit'),
        items: [
          { label: t('menu.undo'), shortcut: 'Ctrl+Z', onSelect: () => execCmd('undo') },
          { type: 'divider' },
          { label: t('menu.cut'), shortcut: 'Ctrl+X', onSelect: () => execCmd('cut') },
          { label: t('menu.copy'), shortcut: 'Ctrl+C', onSelect: () => execCmd('copy') },
          { label: t('menu.paste'), shortcut: 'Ctrl+V', onSelect: handlePaste },
          { type: 'divider' },
          {
            label: t('menu.selectAll'),
            shortcut: 'Ctrl+A',
            onSelect: () => execCmd('selectAll'),
          },
        ],
      },
      {
        id: 'view',
        label: t('menu.view'),
        items: [
          {
            label: t('wordpad.toolbar'),
            checked: showToolbar,
            onSelect: () => setShowToolbar((v) => !v),
          },
          {
            label: t('wordpad.formatBar'),
            checked: showFormatBar,
            onSelect: () => setShowFormatBar((v) => !v),
          },
          {
            label: t('wordpad.ruler'),
            checked: showRuler,
            onSelect: () => setShowRuler((v) => !v),
          },
          {
            label: t('menu.statusBar'),
            checked: showStatusBar,
            onSelect: () => setShowStatusBar((v) => !v),
          },
        ],
      },
      {
        id: 'insert',
        label: t('wordpad.menuInsert'),
        items: [{ label: t('wordpad.dateTime'), onSelect: handleInsertDateTime }],
      },
      {
        id: 'format',
        label: t('wordpad.menuFormat'),
        items: [
          {
            label: t('wordpad.bold'),
            shortcut: 'Ctrl+B',
            checked: fmtState.bold,
            onSelect: () => execCmd('bold'),
          },
          {
            label: t('wordpad.italic'),
            shortcut: 'Ctrl+I',
            checked: fmtState.italic,
            onSelect: () => execCmd('italic'),
          },
          {
            label: t('wordpad.underline'),
            shortcut: 'Ctrl+U',
            checked: fmtState.underline,
            onSelect: () => execCmd('underline'),
          },
          { type: 'divider' },
          {
            label: t('wordpad.alignLeft'),
            checked: fmtState.align === 'left',
            onSelect: () => execCmd('justifyLeft'),
          },
          {
            label: t('wordpad.alignCenter'),
            checked: fmtState.align === 'center',
            onSelect: () => execCmd('justifyCenter'),
          },
          {
            label: t('wordpad.alignRight'),
            checked: fmtState.align === 'right',
            onSelect: () => execCmd('justifyRight'),
          },
          { type: 'divider' },
          {
            label: t('wordpad.bulletStyle'),
            checked: fmtState.bullet,
            onSelect: () => execCmd('insertUnorderedList'),
          },
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          { label: t('menu.helpTopics'), onSelect: () => openApp('help') },
          { type: 'divider' },
          { label: t('wordpad.about'), onSelect: () => setShowAbout(true) },
        ],
      },
    ],
    [
      close,
      execCmd,
      fmtState,
      handleInsertDateTime,
      handleNew,
      handleOpenDialog,
      handlePaste,
      handleSave,
      handleSaveAsDialog,
      openApp,
      showFormatBar,
      showRuler,
      showStatusBar,
      showToolbar,
      t,
    ],
  )

  return (
    <div
      className="w95-shell-app w95-wp-app"
      onMouseDown={() => {
        if (colorMenuOpen) setColorMenuOpen(false)
      }}
      role="presentation"
    >
      <Win95Menubar menus={menus} />

      {showToolbar ? (
        <div className="w95-wp-toolbar">
          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('menu.new')}
            onClick={handleNew}
          >
            <NewDocGlyph />
          </button>
          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('menu.open')}
            onClick={handleOpenDialog}
          >
            <OpenDocGlyph />
          </button>
          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('menu.saveAs')}
            onClick={handleSave}
          >
            <SaveGlyph />
          </button>
          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('wordpad.print')}
            onClick={() => window.print()}
          >
            <PrintGlyph />
          </button>

          <span className="w95-wp-sep" aria-hidden="true" />

          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('menu.cut')}
            onClick={() => execCmd('cut')}
          >
            <CutGlyph />
          </button>
          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('menu.copy')}
            onClick={() => execCmd('copy')}
          >
            <CopyGlyph />
          </button>
          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('menu.paste')}
            onClick={handlePaste}
          >
            <PasteGlyph />
          </button>
          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('menu.undo')}
            onClick={() => execCmd('undo')}
          >
            <UndoGlyph />
          </button>

          <span className="w95-wp-sep" aria-hidden="true" />

          <button
            type="button"
            className="w95-wp-tool w95-bevel-out"
            title={t('wordpad.dateTime')}
            onClick={handleInsertDateTime}
          >
            <DateTimeGlyph />
          </button>
        </div>
      ) : null}

      {showFormatBar ? (
        <div className="w95-wp-toolbar">
          <Win95Select
            aria-label={locale === 'ko' ? '글꼴' : 'Font family'}
            className="w95-wp-select w95-wp-select--font"
            width={146}
            value={fontFamily}
            options={BITMAP_FONTS.map((font) => ({
              value: font.family,
              label: (
                <span style={{ fontFamily: `"${font.family}", sans-serif` }}>
                  {locale === 'ko' ? font.labelKo : font.labelEn}
                </span>
              ),
            }))}
            onChange={applyFontFamily}
          />

          <Win95Select
            aria-label={locale === 'ko' ? '글꼴 크기' : 'Font size'}
            className="w95-wp-select w95-wp-select--size"
            width={50}
            value={fontSizePx}
            options={FONT_SIZES.map((size) => ({ value: size, label: size }))}
            onChange={applyFontSize}
          />

          <span className="w95-wp-sep" aria-hidden="true" />

          <button
            type="button"
            className={`w95-wp-tool${fmtState.bold ? ' w95-wp-tool--active' : ' w95-bevel-out'}`}
            title={t('wordpad.bold')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCmd('bold')}
          >
            <BoldGlyph />
          </button>
          <button
            type="button"
            className={`w95-wp-tool${fmtState.italic ? ' w95-wp-tool--active' : ' w95-bevel-out'}`}
            title={t('wordpad.italic')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCmd('italic')}
          >
            <ItalicGlyph />
          </button>
          <button
            type="button"
            className={`w95-wp-tool${fmtState.underline ? ' w95-wp-tool--active' : ' w95-bevel-out'}`}
            title={t('wordpad.underline')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCmd('underline')}
          >
            <UnderlineGlyph />
          </button>

          <div
            className="w95-wp-color-wrap"
            onMouseDown={(e) => e.stopPropagation()}
            role="presentation"
          >
            <button
              type="button"
              className={`w95-wp-tool${colorMenuOpen ? ' w95-wp-tool--active' : ' w95-bevel-out'}`}
              title={t('wordpad.color')}
              onClick={() => setColorMenuOpen((o) => !o)}
            >
              <ColorGlyph />
            </button>
            {colorMenuOpen ? (
              <div className="w95-wp-color-menu w95-window-frame">
                {TEXT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`w95-wp-color-swatch${textColor === hex ? ' w95-wp-color-swatch--active' : ''}`}
                    style={{ background: hex }}
                    aria-label={hex}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setTextColor(hex)
                      setColorMenuOpen(false)
                      execCmd('foreColor', hex)
                    }}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <span className="w95-wp-sep" aria-hidden="true" />

          <button
            type="button"
            className={`w95-wp-tool${fmtState.align === 'left' ? ' w95-wp-tool--active' : ' w95-bevel-out'}`}
            title={t('wordpad.alignLeft')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCmd('justifyLeft')}
          >
            <AlignGlyph align="left" />
          </button>
          <button
            type="button"
            className={`w95-wp-tool${fmtState.align === 'center' ? ' w95-wp-tool--active' : ' w95-bevel-out'}`}
            title={t('wordpad.alignCenter')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCmd('justifyCenter')}
          >
            <AlignGlyph align="center" />
          </button>
          <button
            type="button"
            className={`w95-wp-tool${fmtState.align === 'right' ? ' w95-wp-tool--active' : ' w95-bevel-out'}`}
            title={t('wordpad.alignRight')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCmd('justifyRight')}
          >
            <AlignGlyph align="right" />
          </button>

          <span className="w95-wp-sep" aria-hidden="true" />

          <button
            type="button"
            className={`w95-wp-tool${fmtState.bullet ? ' w95-wp-tool--active' : ' w95-bevel-out'}`}
            title={t('wordpad.bulletStyle')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCmd('insertUnorderedList')}
          >
            <BulletListGlyph />
          </button>
        </div>
      ) : null}

      {showRuler ? (
        <div className="w95-wp-ruler" aria-hidden="true">
          <div className="w95-wp-ruler__track w95-bevel-in">
            <span className="w95-wp-ruler__marker" />
            {[1, 2, 3, 4, 5, 6].map((inch) => (
              <div key={inch} className="w95-wp-ruler__inch">
                <span className="w95-wp-ruler__tick" />
                <span className="w95-wp-ruler__tick w95-wp-ruler__tick--mid" />
                <span className="w95-wp-ruler__tick" />
                <span className="w95-wp-ruler__num">{inch}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="w95-wp-editor-wrap w95-bevel-in">
        <div
          ref={editorRef}
          className="w95-wp-editor"
          contentEditable
          suppressContentEditableWarning
          spellCheck={false}
          style={{
            fontFamily: `"${defaultFontFamily}", sans-serif`,
            fontSize: `${defaultFontSizePx}px`,
          }}
          onBlur={saveSelection}
          onKeyUp={refreshFormatState}
          onMouseUp={refreshFormatState}
          onKeyDown={(e) => {
            if (e.key === 'F1') {
              e.preventDefault()
              openApp('help')
            } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
              e.preventDefault()
              handleSave()
            }
          }}
        />
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">{t('wordpad.statusHelp')}</div>
        </div>
      ) : null}

      {showAbout ? (
        <Win95Alert
          title={t('app.wordpad.short')}
          message={t('wordpad.aboutMessage')}
          type="info"
          okLabel={t('common.ok')}
          onClose={() => setShowAbout(false)}
        />
      ) : null}

      <Win95FileDialog
        open={fileDialog === 'open'}
        mode="open"
        title={t('fileDialog.openTitle')}
        initialFolderId={FS_FOLDER_ID.MY_DOCUMENTS}
        filters={htmlFilters}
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
        defaultFileName={locale === 'ko' ? '제목없음.wri' : 'Untitled.wri'}
        filters={htmlFilters}
        onCancel={() => setFileDialog(null)}
        onOpen={() => {}}
        onSave={(folderId, name) => {
          const htmlBody = editorRef.current?.innerHTML ?? ''
          const node = createFile({
            parentId: folderId,
            name,
            kind: 'rtf-html',
            content: htmlBody,
          })
          if (node) {
            setFileId(node.id)
            setTitle(`${node.name} - ${t('app.wordpad.short')}`)
          }
          setFileDialog(null)
        }}
      />
    </div>
  )
}
