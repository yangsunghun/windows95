import { useMemo, useState, type CSSProperties } from 'react'
import { Win95IconLabel } from '../../components/win95-icon-label'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { FS_FOLDER_ID } from '../../fs'
import { formatPathLabel } from '../../fs/fs-path'
import { iconSrcForFsNode } from '../../fs/fs-launch'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import { scheduleWithBusy } from '../../lib/busy-cursor'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

export function RecycleApp({ close, openApp, openFsNode }: AppWindowProps) {
  const { t } = useI18n()
  const { listChildren, nodes, restoreFromTrash, emptyTrash } = useFs()
  const items = useMemo(() => listChildren(FS_FOLDER_ID.TRASH), [listChildren])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showStatusBar, setShowStatusBar] = useState(true)

  const totalBytes = useMemo(
    () => items.reduce((sum, item) => sum + (item.kind === 'folder' ? 0 : item.size), 0),
    [items],
  )

  const selected = items.find((item) => item.id === selectedId) ?? null

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          {
            label: t('menu.emptyRecycle'),
            disabled: items.length === 0,
            onSelect: () => {
              scheduleWithBusy('wait', 360, () => {
                emptyTrash()
                playSound('ding')
                setSelectedId(null)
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
            disabled: !selected,
            onSelect: () => {
              if (selected && restoreFromTrash(selected.id)) setSelectedId(null)
            },
          },
          { type: 'divider' },
          {
            label: t('menu.selectAll'),
            shortcut: 'Ctrl+A',
            disabled: items.length === 0,
            onSelect: () => {
              if (items[0]) setSelectedId(items[0].id)
            },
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
    [close, emptyTrash, items, openApp, restoreFromTrash, selected, showStatusBar, t, viewMode],
  )

  return (
    <div className="w95-shell-app">
      <Win95Menubar menus={menus} />
      <div
        className="w95-explorer-view w95-bevel-in"
        onMouseDown={(e) => {
          if (!e.currentTarget.closest('.w95-window--inactive')) setSelectedId(null)
        }}
        role="presentation"
      >
        <div className="w95-icon-grid">
          {items.map((node) => (
            <button
              key={node.id}
              type="button"
              className={`w95-grid-icon${selectedId === node.id ? ' w95-grid-icon--selected' : ''}${focusedId === node.id ? ' w95-grid-icon--focused' : ''}`}
              onMouseDown={(e) => {
                e.stopPropagation()
                setSelectedId(node.id)
                setFocusedId(node.id)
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
      </div>
      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {t('status.objects', { count: items.length })}
          </div>
          <div className="w95-statusbar__pane w95-tray">
            {t('status.bytes', { count: totalBytes })}
          </div>
        </div>
      ) : null}
      {selected ? (
        <p className="w95-sr-only" aria-live="polite">
          {formatPathLabel(selected.id, nodes)}
        </p>
      ) : null}
    </div>
  )
}