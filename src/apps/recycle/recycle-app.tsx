import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Win95IconLabel } from '../../components/win95-icon-label'
import type { MenubarMenu } from '../../components/win95-menubar'
import {
  Win95ExplorerToolSprite,
  Win95Rebar,
  Win95RebarAddressBand,
  Win95RebarMenubarRow,
  Win95RebarSeparator,
  Win95RebarSplitButton,
  Win95RebarToolbarRow,
  Win95RebarToolButton,
  Win95ShellStatusZone,
  type RebarAddressLocation,
  type RebarMenuItem,
} from '../../components/win95-rebar'
import { FS_FOLDER_ID } from '../../fs'
import { formatFsSize, fsNodeTypeKey } from '../../fs/fs-format'
import { iconSrcForFsNode } from '../../fs/fs-launch'
import { formatPathLabel } from '../../fs/fs-path'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import { scheduleWithBusy } from '../../lib/busy-cursor'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

export function RecycleApp({ close, openApp, openFsNode }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { listChildren, nodes, canUndo, restoreFromTrash, emptyTrash, undo } = useFs()
  const items = listChildren(FS_FOLDER_ID.TRASH)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showToolbar, setShowToolbar] = useState(true)
  const [showAddressBar, setShowAddressBar] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const shellRef = useRef<HTMLDivElement>(null)

  const selectedItems = items.filter((item) => selectedIds.has(item.id))

  const totalBytes = (selectedItems.length > 0 ? selectedItems : items).reduce(
    (sum, item) => sum + (item.kind === 'folder' ? 0 : item.size),
    0,
  )

  const selectItem = (id: string, additive: boolean) => {
    setSelectedIds((prev) => {
      if (!additive) return new Set([id])
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setFocusedId(id)
  }

  const selectAll = () => {
    setSelectedIds(new Set(items.map((item) => item.id)))
    if (items[0]) setFocusedId(items[0].id)
  }

  const invertSelection = () => {
    setSelectedIds((prev) => {
      const next = new Set<string>()
      for (const item of items) {
        if (!prev.has(item.id)) next.add(item.id)
      }
      return next
    })
  }

  const restoreSelected = () => {
    if (selectedItems.length === 0) return
    let restoredAny = false
    for (const item of selectedItems) {
      if (restoreFromTrash(item.id)) restoredAny = true
    }
    if (restoredAny) setSelectedIds(new Set())
  }

  const handleEmptyRecycle = () => {
    if (items.length === 0) return
    scheduleWithBusy('wait', 360, () => {
      emptyTrash()
      playSound('ding')
      setSelectedIds(new Set())
    })
  }

  const cycleViewMode = () => {
    setViewMode((prev) => (prev === 'large' ? 'small' : prev === 'small' ? 'details' : 'large'))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const mod = event.ctrlKey || event.metaKey
    if (mod && !event.altKey) {
      const k = event.key.toLowerCase()
      if (k === 'a') {
        event.preventDefault()
        selectAll()
        return
      }
      if (k === 'z' && canUndo) {
        event.preventDefault()
        if (undo()) setSelectedIds(new Set())
      }
    }
  }

  const viewsMenuItems: RebarMenuItem[] = [
    {
      key: 'large',
      label: t('menu.largeIcons'),
      radio: viewMode === 'large',
      onSelect: () => setViewMode('large'),
    },
    {
      key: 'small',
      label: t('menu.smallIcons'),
      radio: viewMode === 'small',
      onSelect: () => setViewMode('small'),
    },
    {
      key: 'details',
      label: t('menu.details'),
      radio: viewMode === 'details',
      onSelect: () => setViewMode('details'),
    },
  ]

  const addressLocations: RebarAddressLocation[] = [
    {
      key: 'recycle',
      label: t('app.recycle.title'),
      iconSrc: '/icons/recycle-bin-small.png',
      active: true,
      onSelect: () => {},
    },
    {
      key: 'computer',
      label: t('app.computer.title'),
      iconSrc: '/icons/computer-small.png',
      onSelect: () => openApp('computer'),
    },
    {
      key: 'drive-c',
      label: 'C:\\',
      iconSrc: '/icons/disk.png',
      onSelect: () => openApp('computer', { folderId: FS_FOLDER_ID.C_DRIVE }),
    },
    {
      key: 'control-panel',
      label: t('computer.controlPanel'),
      iconSrc: '/icons/control-panel.png',
      onSelect: () => openApp('control-panel'),
    },
    {
      key: 'printers',
      label: t('computer.printers'),
      iconSrc: '/icons/folder-printers-small.png',
      onSelect: () => openApp('printers'),
    },
  ]

  const menus: MenubarMenu[] = [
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
          onSelect: handleEmptyRecycle,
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
          label: t('explorer.tbUndo'),
          shortcut: 'Ctrl+Z',
          disabled: !canUndo,
          onSelect: () => {
            if (undo()) setSelectedIds(new Set())
          },
        },
        { type: 'divider' },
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
          label: t('explorer.toolbar'),
          checked: showToolbar,
          onSelect: () => setShowToolbar((v) => !v),
        },
        {
          label: t('explorer.addressBar'),
          checked: showAddressBar,
          onSelect: () => setShowAddressBar((v) => !v),
        },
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
      id: 'go',
      label: t('explorer.menuGo'),
      items: [
        { label: t('app.computer.title'), onSelect: () => openApp('computer') },
        { label: t('app.explorer.short'), onSelect: () => openApp('explorer') },
      ],
    },
    {
      id: 'favorites',
      label: t('explorer.menuFavorites'),
      items: [
        { label: t('app.ie.title'), onSelect: () => openApp('internet-explorer') },
        {
          label: formatPathLabel(FS_FOLDER_ID.MY_DOCUMENTS, nodes),
          onSelect: () => openApp('computer', { folderId: FS_FOLDER_ID.MY_DOCUMENTS }),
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
  ]

  const primarySelected = selectedItems[0] ?? null

  return (
    <div
      ref={shellRef}
      className="w95-shell-app"
      tabIndex={-1}
      style={{ outline: 'none' }}
      onKeyDown={handleKeyDown}
    >
      <Win95Rebar>
        <Win95RebarMenubarRow menus={menus} />

      {showToolbar ? (
        <Win95RebarToolbarRow>
          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="back" />}
            label={t('explorer.tbBack')}
            disabled
            menuItems={[]}
            onClick={() => {}}
          />
          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="forward" />}
            label={t('explorer.tbForward')}
            disabled
            menuItems={[]}
            onClick={() => {}}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="up" />}
            label={t('explorer.tbUp')}
            title={t('menu.upOneLevel')}
            disabled
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="cut" />}
            label={t('explorer.tbCut')}
            title={t('menu.cut')}
            disabled
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="copy" />}
            label={t('explorer.tbCopy')}
            title={t('menu.copy')}
            disabled
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="paste" />}
            label={t('explorer.tbPaste')}
            title={t('menu.paste')}
            disabled
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="undo" />}
            label={t('explorer.tbUndo')}
            disabled={!canUndo}
            onClick={() => {
              if (undo()) setSelectedIds(new Set())
            }}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="delete" />}
            label={t('explorer.tbDelete')}
            title={t('menu.emptyRecycle')}
            disabled={items.length === 0}
            onClick={handleEmptyRecycle}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="properties" />}
            label={t('explorer.tbProperties')}
            onClick={() => openApp('system-properties')}
          />

          <Win95RebarSeparator />

          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="views" />}
            label={t('explorer.tbViews')}
            menuItems={viewsMenuItems}
            showCheckColumn
            menuMinWidth={118}
            align="right"
            onClick={cycleViewMode}
          />
        </Win95RebarToolbarRow>
      ) : null}

      {showAddressBar ? (
        <Win95RebarAddressBand
          label={t('explorer.address')}
          iconSrc="/icons/recycle-bin-small.png"
          text={t('app.recycle.title')}
          locations={addressLocations}
        />
      ) : null}
      </Win95Rebar>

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
                      {node.kind === 'folder' ? '' : formatFsSize(node.size, locale)}
                    </span>
                    <span className="w95-details-row__desc">{t(fsNodeTypeKey(node))}</span>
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
          <div className="w95-statusbar__pane w95-statusbar__pane--size w95-tray">
            {t('status.bytes', { count: totalBytes })}
          </div>
          <Win95ShellStatusZone label={t('app.computer.title')} />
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
