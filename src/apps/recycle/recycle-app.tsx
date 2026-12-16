import { useCallback, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Win95IconLabel } from '../../components/win95-icon-label'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { FS_FOLDER_ID } from '../../fs'
import { formatPathLabel } from '../../fs/fs-path'
import { iconSrcForFsNode } from '../../fs/fs-launch'
import type { FsNode } from '../../fs/types'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import { scheduleWithBusy } from '../../lib/busy-cursor'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

function formatSize(bytes: number, locale: 'en' | 'ko'): string {
  if (bytes < 1024) {
    return locale === 'ko' ? `${bytes}바이트` : `${bytes} bytes`
  }
  const kb = Math.max(1, Math.ceil(bytes / 1024))
  return `${kb}KB`
}

export function RecycleApp({ close, openApp, openFsNode }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { listChildren, nodes, restoreFromTrash, emptyTrash } = useFs()
  const items = useMemo(() => listChildren(FS_FOLDER_ID.TRASH), [listChildren])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showStatusBar, setShowStatusBar] = useState(true)
  const shellRef = useRef<HTMLDivElement>(null)

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.has(item.id)),
    [items, selectedIds],
  )

  const totalBytes = useMemo(() => {
    const source = selectedItems.length > 0 ? selectedItems : items
    return source.reduce((sum, item) => sum + (item.kind === 'folder' ? 0 : item.size), 0)
  }, [items, selectedItems])

  const selectItem = useCallback((id: string, additive: boolean) => {
    setSelectedIds((prev) => {
      if (!additive) return new Set([id])
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setFocusedId(id)
  }, [])

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(items.map((item) => item.id)))
    if (items[0]) setFocusedId(items[0].id)
  }, [items])

  const invertSelection = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set<string>()
      for (const item of items) {
        if (!prev.has(item.id)) next.add(item.id)
      }
      return next
    })
  }, [items])

  const restoreSelected = useCallback(() => {
    if (selectedItems.length === 0) return
    let restoredAny = false
    for (const item of selectedItems) {
      if (restoreFromTrash(item.id)) restoredAny = true
    }
    if (restoredAny) setSelectedIds(new Set())
  }, [restoreFromTrash, selectedItems])

  const typeLabelForNode = useCallback(
    (node: FsNode): string => {
      if (node.kind === 'folder') return t('explorer.type.folder')
      if (node.kind === 'image') return t('explorer.type.bitmap')
      if (node.kind === 'rtf-html') return t('explorer.type.document')
      return t('explorer.type.text')
    },
    [t],
  )

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'a') {
        event.preventDefault()
        selectAll()
      }
    },
    [selectAll],
  )

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          {
            label: t('recycle.restore'),
            disabled: selectedItems.length === 0,
            onSelect: restoreSelected,
          },
          {
            label: t('menu.emptyRecycle'),
            disabled: items.length === 0,
            onSelect: () => {
              scheduleWithBusy('wait', 360, () => {
                emptyTrash()
                playSound('ding')
                setSelectedIds(new Set())
              })
            },
          },
          { type: 'divider' },
          { label: t('menu.close'), onSelect: close },
        ],
      },
      {
        id: 'edit',
        label: t('menu.edit'),
        items: [
          {
            label: t('recycle.restore'),
            disabled: selectedItems.length === 0,
            onSelect: restoreSelected,
          },
          { type: 'divider' },
          {
            label: t('menu.selectAll'),
            shortcut: 'Ctrl+A',
            disabled: items.length === 0,
            onSelect: selectAll,
          },
          {
            label: t('menu.invertSelection'),
            disabled: items.length === 0,
            onSelect: invertSelection,
          },
        ],
      },
      {
        id: 'view',
        label: t('menu.view'),
        items: [
          {
            label: t('menu.statusBar'),
            checked: showStatusBar,
            onSelect: () => setShowStatusBar((s) => !s),
          },
          { type: 'divider' },
          {
            label: t('menu.largeIcons'),
            checked: viewMode === 'large',
            onSelect: () => setViewMode('large'),
          },
          {
            label: t('menu.smallIcons'),
            checked: viewMode === 'small',
            onSelect: () => setViewMode('small'),
          },
          {
            label: t('menu.details'),
            checked: viewMode === 'details',
            onSelect: () => setViewMode('details'),
          },
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          { label: t('menu.helpTopics'), onSelect: () => openApp('help') },
          { type: 'divider' },
          { label: t('menu.aboutWindows'), onSelect: () => openApp('welcome') },
        ],
      },
    ],
    [
      close,
      emptyTrash,
      invertSelection,
      items.length,
      openApp,
      restoreSelected,
      selectAll,
      selectedItems.length,
      showStatusBar,
      t,
      viewMode,
    ],
  )

  const primarySelected = selectedItems[0] ?? null

  return (
    <div
      ref={shellRef}
      className="w95-shell-app"
      tabIndex={-1}
      style={{ outline: 'none' }}
      onKeyDown={handleKeyDown}
    >
      <Win95Menubar menus={menus} />
      <div
        className={`w95-explorer-view w95-bevel-in${
          viewMode === 'details' ? ' w95-explorer-view--details' : ''
        }`}
        onMouseDown={(e) => {
          shellRef.current?.focus()
          if (!e.currentTarget.closest('.w95-window--inactive')) {
            setSelectedIds(new Set())
          }
        }}
        role="presentation"
      >
        {viewMode === 'details' ? (
          <div className="w95-exp-details-table">
            <div className="w95-exp-details-header">
              <span className="w95-bevel-out">{t('menu.colName')}</span>
              <span className="w95-bevel-out w95-exp-details-header--num">
                {t('explorer.colSize')}
              </span>
              <span className="w95-bevel-out">{t('explorer.colType')}</span>
              <span className="w95-bevel-out">
                {locale === 'ko' ? '원래 위치' : 'Original Location'}
              </span>
            </div>
            <div className="w95-exp-details-body">
              {items.map((node) => {
                const selected = selectedIds.has(node.id)
                const origPath = node.originalParentId
                  ? formatPathLabel(node.originalParentId, nodes)
                  : 'C:\\'
                return (
                  <button
                    key={node.id}
                    type="button"
                    className={`w95-exp-details-row${selected ? ' w95-details-row--selected' : ''}`}
                    onMouseDown={(e) => {
                      e.stopPropagation()
                      shellRef.current?.focus()
                      selectItem(node.id, e.ctrlKey || e.metaKey)
                    }}
                    onDoubleClick={() => openFsNode(node.id)}
                  >
                    <span className="w95-details-row__name">
                      <img src={iconSrcForFsNode(node)} alt="" width={16} height={16} draggable={false} />
                      <span className="w95-details-row__desc">{node.name}</span>
                    </span>
                    <span className="w95-exp-details-num">
                      {node.kind === 'folder' ? '' : formatSize(node.size, locale)}
                    </span>
                    <span className="w95-details-row__desc">{typeLabelForNode(node)}</span>
                    <span className="w95-details-row__desc">{origPath}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : viewMode === 'small' ? (
          <div className="w95-icon-list-small">
            {items.map((node) => (
              <button
                key={node.id}
                type="button"
                className={`w95-small-icon${selectedIds.has(node.id) ? ' w95-small-icon--selected' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  shellRef.current?.focus()
                  selectItem(node.id, e.ctrlKey || e.metaKey)
                }}
                onDoubleClick={() => openFsNode(node.id)}
              >
                <img src={iconSrcForFsNode(node)} alt="" width={16} height={16} draggable={false} />
                <span>{node.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="w95-icon-grid">
            {items.map((node) => (
              <button
                key={node.id}
                type="button"
                className={`w95-grid-icon${selectedIds.has(node.id) ? ' w95-grid-icon--selected' : ''}${
                  focusedId === node.id ? ' w95-grid-icon--focused' : ''
                }`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  shellRef.current?.focus()
                  selectItem(node.id, e.ctrlKey || e.metaKey)
                }}
                onDoubleClick={() => openFsNode(node.id)}
              >
                <span
                  className="w95-icon-glyph"
                  style={{ '--w95-icon-mask': `url("${iconSrcForFsNode(node)}")` } as CSSProperties}
                >
                  <img src={iconSrcForFsNode(node)} alt="" width={32} height={32} draggable={false} />
                </span>
                <Win95IconLabel text={node.name} className="w95-grid-icon__label" />
              </button>
            ))}
          </div>
        )}
      </div>
      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {selectedItems.length > 0
              ? t('explorer.statusSelected', { count: selectedItems.length })
              : t('status.objects', { count: items.length })}
          </div>
          <div className="w95-statusbar__pane w95-tray">
            {t('status.bytes', { count: totalBytes })}
          </div>
        </div>
      ) : null}
      {primarySelected ? (
        <p className="w95-sr-only" aria-live="polite">
          {formatPathLabel(primarySelected.id, nodes)}
        </p>
      ) : null}
    </div>
  )
}
