import { useCallback, useEffect, useMemo, useState } from 'react'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { FS_FOLDER_ID } from '../../fs'
import { formatPathLabel } from '../../fs/fs-path'
import { iconSrcForFsNode } from '../../fs/fs-launch'
import { useFs } from '../../fs/use-fs'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { FsNode } from '../../fs/types'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

type ComputerRootItem = {
  id: string
  labelKey: TranslationKey
  iconSrc: string
  targetAppId?: string
  folderId?: string
}

const ROOT_ITEMS: ComputerRootItem[] = [
  { id: 'floppy', labelKey: 'computer.floppy', iconSrc: '/icons/diskette.png' },
  {
    id: 'drive-c',
    labelKey: 'computer.driveC',
    iconSrc: '/icons/disk.png',
    folderId: FS_FOLDER_ID.C_DRIVE,
  },
  {
    id: 'control-panel',
    labelKey: 'computer.controlPanel',
    iconSrc: '/icons/control-panel.png',
    targetAppId: 'control-panel',
  },
  { id: 'printers', labelKey: 'computer.printers', iconSrc: '/icons/folder-printers.png' },
]

export function ComputerApp({
  close,
  openApp,
  openFsNode,
  launchParams,
  setTitle,
}: AppWindowProps) {
  const { t } = useI18n()
  const { listChildren, nodes, readNode, moveToTrash, renameNode } = useFs()
  const [folderId, setFolderId] = useState<string | null>(() => launchParams?.folderId ?? null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showStatusBar, setShowStatusBar] = useState(true)

  useEffect(() => {
    if (folderId) {
      setTitle(`${formatPathLabel(folderId, nodes)} - ${t('app.computer.title')}`)
    } else {
      setTitle(t('app.computer.title'))
    }
  }, [folderId, nodes, setTitle, t])

  const fsEntries = useMemo(() => (folderId ? listChildren(folderId) : []), [folderId, listChildren])

  const objectCount = folderId ? fsEntries.length : ROOT_ITEMS.length

  const goUp = useCallback(() => {
    if (!folderId) return
    const folder = readNode(folderId)
    if (!folder?.parentId) {
      setFolderId(null)
      setSelectedKey(null)
      return
    }
    setFolderId(folder.parentId)
    setSelectedKey(null)
  }, [folderId, readNode])

  const openRootItem = useCallback(
    (item: ComputerRootItem) => {
      if (item.folderId) {
        setFolderId(item.folderId)
        setSelectedKey(item.id)
        return
      }
      if (item.targetAppId) openApp(item.targetAppId)
    },
    [openApp],
  )

  const openFsEntry = useCallback(
    (node: FsNode) => {
      if (node.kind === 'folder') {
        setFolderId(node.id)
        setSelectedKey(node.id)
        return
      }
      openFsNode(node.id)
    },
    [openFsNode],
  )

  const selectedRoot =
    folderId === null ? (ROOT_ITEMS.find((item) => item.id === selectedKey) ?? null) : null
  const selectedFs = folderId
    ? (fsEntries.find((node) => node.id === selectedKey) ?? null)
    : null

  const deleteSelected = useCallback(() => {
    if (!selectedFs) return
    moveToTrash(selectedFs.id)
    setSelectedKey(null)
  }, [moveToTrash, selectedFs])

  const renameSelected = useCallback(() => {
    if (!selectedFs) return
    const next = window.prompt(t('explorer.renamePrompt'), selectedFs.name)
    if (!next) return
    renameNode(selectedFs.id, next)
  }, [renameNode, selectedFs, t])

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          {
            label: t('menu.open'),
            disabled: folderId
              ? !selectedFs
              : !selectedRoot?.targetAppId && !selectedRoot?.folderId,
            onSelect: () => {
              if (folderId && selectedFs) openFsEntry(selectedFs)
              else if (selectedRoot) openRootItem(selectedRoot)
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
          { label: t('menu.cut'), shortcut: 'Ctrl+X', disabled: true },
          { label: t('menu.copy'), shortcut: 'Ctrl+C', disabled: true },
          { label: t('menu.paste'), shortcut: 'Ctrl+V', disabled: true },
          { type: 'divider' },
          {
            label: t('ctx.delete'),
            shortcut: 'Del',
            disabled: !selectedFs,
            onSelect: deleteSelected,
          },
          {
            label: t('ctx.rename'),
            shortcut: 'F2',
            disabled: !selectedFs,
            onSelect: renameSelected,
          },
          { type: 'divider' },
          {
            label: t('menu.selectAll'),
            shortcut: 'Ctrl+A',
            onSelect: () => {
              if (folderId && fsEntries[0]) setSelectedKey(fsEntries[0].id)
              else if (ROOT_ITEMS[0]) setSelectedKey(ROOT_ITEMS[0].id)
            },
          },
        ],
      },
      {
        id: 'view',
        label: t('menu.view'),
        items: [
          {
            label: t('menu.upOneLevel'),
            disabled: !folderId,
            onSelect: goUp,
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
          { type: 'divider' },
          {
            label: t('menu.refresh'),
            shortcut: 'F5',
            onSelect: () => setSelectedKey(null),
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
      folderId,
      fsEntries,
      openApp,
      deleteSelected,
      goUp,
      openFsEntry,
      openRootItem,
      renameSelected,
      selectedFs,
      selectedRoot,
      showStatusBar,
      t,
      viewMode,
    ],
  )

  const renderRootLarge = () => (
    <div className="w95-icon-grid">
      {ROOT_ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`w95-grid-icon${selectedKey === item.id ? ' w95-grid-icon--selected' : ''}`}
          onMouseDown={(e) => {
            e.stopPropagation()
            setSelectedKey(item.id)
          }}
          onDoubleClick={() => openRootItem(item)}
        >
          <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} />
          <span>{t(item.labelKey)}</span>
        </button>
      ))}
    </div>
  )

  const renderFsLarge = () => (
    <div className="w95-icon-grid">
      {fsEntries.map((node) => (
        <button
          key={node.id}
          type="button"
          className={`w95-grid-icon${selectedKey === node.id ? ' w95-grid-icon--selected' : ''}`}
          onMouseDown={(e) => {
            e.stopPropagation()
            setSelectedKey(node.id)
          }}
          onDoubleClick={() => openFsEntry(node)}
        >
          <img src={iconSrcForFsNode(node)} alt="" width={32} height={32} draggable={false} />
          <span>{node.name}</span>
        </button>
      ))}
    </div>
  )

  return (
    <div className="w95-shell-app">
      <Win95Menubar menus={menus} />

      <div
        className={`w95-explorer-view w95-bevel-in${viewMode === 'details' ? ' w95-explorer-view--details' : ''}`}
        onMouseDown={() => setSelectedKey(null)}
        role="presentation"
      >
        {folderId === null
          ? viewMode === 'large'
            ? renderRootLarge()
            : renderRootLarge()
          : viewMode === 'large'
            ? renderFsLarge()
            : renderFsLarge()}
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {t('status.objects', { count: objectCount })}
          </div>
        </div>
      ) : null}
    </div>
  )
}