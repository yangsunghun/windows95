import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { FsMoveErrorAlert } from '../../components/fs-move-error-alert'
import { Win95IconLabel } from '../../components/win95-icon-label'
import { Win95RenameDialog } from '../../components/win95-rename-dialog'
import { Win95ShortcutBadge, Win95ShortcutDialog } from '../../components/win95-shortcut-dialog'
import { type MenubarMenu } from '../../components/win95-menubar'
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
import { formatFsModified, formatFsSize, fsNodeTypeKey } from '../../fs/fs-format'
import { formatPathLabel } from '../../fs/fs-path'
import {
  clearFsDropHighlight,
  paintFsDropHighlight,
  readFsPointerDrop,
  readShortcutDropFolder,
} from '../../fs/drop-target'
import {
  clearFsClipboard,
  isNodeCut,
  setFsClipboard,
  useFsClipboard,
} from '../../fs/fs-clipboard'
import {
  encodeShortcutContent,
  formatShortcutName,
  iconSrcForFsNode,
  type ShortcutPayload,
} from '../../fs/fs-launch'
import type { FsNode } from '../../fs/types'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import { playSound } from '../../lib/sound-engine'
import { findSpatialNeighbor, isNavDirection, type SpatialItem } from '../../lib/spatial-nav'
import {
  canvasSize,
  gridPoint,
  gridPositions,
  lineUpPositions,
  loadIconLayout,
  nextFreePoint,
  orderByPosition,
  reorderToCell,
  sameIconPositions,
  saveIconLayout,
  type IconPoint,
} from '../computer/icon-layout'
import { CONTROL_PANEL_APPLETS } from '../control-panel/applets'
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

type VirtualNodeId = 'desktop' | 'computer' | 'floppy' | 'control-panel' | 'printers'
type TreeNodeId = VirtualNodeId | string

type TreeRow = {
  /** Globally unique React key (since C:\Desktop subfolders appear under both Desktop root and C:\Desktop) */
  rowKey: string
  id: TreeNodeId
  label: string
  iconSrc: string
  depth: number
  hasChildren: boolean
  expanded: boolean
  isLast: boolean
  ancestorHasNext: boolean[]
  realFolderId?: string
  isTrash?: boolean
}

type RightEntry =
  | {
      kind: 'virtual'
      key: string
      label: string
      iconSrc: string
      typeLabel: string
      targetTreeId?: TreeNodeId
      targetAppId?: string
    }
  | {
      kind: 'fs'
      key: string
      node: FsNode
      iconSrc: string
      typeLabel: string
    }

type ContextMenuState = {
  x: number
  y: number
  targetNodeId: string | null
}

/** Authentic Win95 SysTreeView32 9x9 pixel-exact +/- button */
function TreeToggleGlyph({ expanded }: { expanded: boolean }) {
  return (
    <svg width="9" height="9" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="9" height="9" fill="#808080" />
      <rect x="1" y="1" width="7" height="7" fill="#ffffff" />
      <rect x="2" y="4" width="5" height="1" fill="#000000" />
      {!expanded ? <rect x="4" y="2" width="1" height="5" fill="#000000" /> : null}
    </svg>
  )
}

export function ExplorerApp({
  close,
  openApp,
  openFsNode,
  launchParams,
  setTitle,
}: AppWindowProps) {
  const { locale, t } = useI18n()
  const {
    nodes,
    canUndo,
    listChildren,
    readNode,
    createFolder,
    createFile,
    renameNode,
    moveNode,
    copyNode,
    moveToTrash,
    restoreFromTrash,
    emptyTrash,
    undo,
  } = useFs()
  const clipboard = useFsClipboard()

  const [selectedTreeId, setSelectedTreeId] = useState<TreeNodeId>(
    () => launchParams?.folderId ?? FS_FOLDER_ID.C_DRIVE,
  )
  const [navHistory, setNavHistory] = useState<{ stack: TreeNodeId[]; index: number }>(() => ({
    stack: [launchParams?.folderId ?? FS_FOLDER_ID.C_DRIVE],
    index: 0,
  }))
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(
    () => new Set<string>(['root:desktop', 'root:computer', `branch:${FS_FOLDER_ID.C_DRIVE}`]),
  )
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set())
  const [focusedKey, setFocusedKey] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showToolbar, setShowToolbar] = useState(true)
  const [showAddressBar, setShowAddressBar] = useState(true)
  const [showAllFolders, setShowAllFolders] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [treeWidth, setTreeWidth] = useState(196)
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [moveErrorName, setMoveErrorName] = useState<string | null>(null)
  const [renameTargetId, setRenameTargetId] = useState<string | null>(null)
  const [iconLayout, setIconLayout] = useState(loadIconLayout)
  const [rightViewWidth, setRightViewWidth] = useState(0)
  const [pendingShortcut, setPendingShortcut] = useState<{
    targetFolderId: string
    entries: Extract<RightEntry, { kind: 'virtual' }>[]
  } | null>(null)
  const [dragGhosts, setDragGhosts] = useState<
    { key: string; iconSrc: string; name: string; x: number; y: number }[]
  >([])
  const [marquee, setMarquee] = useState<{ x: number; y: number; width: number; height: number } | null>(
    null,
  )

  const shellRef = useRef<HTMLDivElement>(null)
  const splitRef = useRef<HTMLDivElement>(null)
  const rightViewRef = useRef<HTMLDivElement>(null)
  const rightCanvasRef = useRef<HTMLDivElement>(null)
  const splitterDragRef = useRef<{ startX: number; originWidth: number } | null>(null)
  const marqueeOriginRef = useRef<{ x: number; y: number } | null>(null)
  const fileDragRef = useRef<{
    kind: 'fs' | 'virtual'
    key: string
    keys: string[]
    startX: number
    startY: number
    offsetX: number
    offsetY: number
    ghostOffsets: Record<string, { x: number; y: number }>
    moved: boolean
  } | null>(null)

  const getTreeLabel = useCallback(
    (id: TreeNodeId): string => {
      if (id === 'desktop') return t('explorer.tree.desktop')
      if (id === 'computer') return t('app.computer.title')
      if (id === 'floppy') return t('computer.floppy')
      if (id === 'control-panel') return t('computer.controlPanel')
      if (id === 'printers') return t('computer.printers')
      if (id === FS_FOLDER_ID.TRASH) return t('app.recycle.title')
      if (id === FS_FOLDER_ID.C_DRIVE) return t('computer.driveC')
      return nodes[id]?.name ?? id
    },
    [nodes, t],
  )

  // Real FS folder target for paste / new folder / new text doc
  const activeRealFolderId: string | null = useMemo(() => {
    if (selectedTreeId === 'desktop') return FS_FOLDER_ID.DESKTOP
    if (
      selectedTreeId === 'computer' ||
      selectedTreeId === 'floppy' ||
      selectedTreeId === 'control-panel' ||
      selectedTreeId === 'printers' ||
      selectedTreeId === FS_FOLDER_ID.TRASH
    ) {
      return null
    }
    return nodes[selectedTreeId]?.kind === 'folder' ? selectedTreeId : null
  }, [nodes, selectedTreeId])

  useEffect(() => {
    const label = getTreeLabel(selectedTreeId)
    setTitle(t('explorer.windowTitle', { name: label }))
  }, [getTreeLabel, selectedTreeId, setTitle, t])

  useEffect(() => {
    if (!contextMenu) return
    const onPointerDown = () => {
      setContextMenu(null)
    }
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContextMenu(null)
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [contextMenu])

  const getChildFolders = useCallback(
    (folderId: string): FsNode[] =>
      listChildren(folderId).filter((node) => node.kind === 'folder'),
    [listChildren],
  )

  // Build flattened visible tree rows for authentic Win95 dotted tree rendering
  const treeRows = useMemo<TreeRow[]>(() => {
    const rows: TreeRow[] = []

    const pushFsSubfolders = (
      parentId: string,
      branchPrefix: string,
      depth: number,
      ancestorHasNext: boolean[],
      visited: Set<string>,
    ) => {
      const subfolders = getChildFolders(parentId)
      subfolders.forEach((folder, idx) => {
        if (visited.has(folder.id)) return
        const isLast = idx === subfolders.length - 1
        const subChildren = getChildFolders(folder.id)
        const rowKey = `${branchPrefix}:${folder.id}`
        const expanded = expandedKeys.has(rowKey)
        rows.push({
          rowKey,
          id: folder.id,
          label: folder.name,
          iconSrc: '/icons/folder.png',
          depth,
          hasChildren: subChildren.length > 0,
          expanded,
          isLast,
          ancestorHasNext,
          realFolderId: folder.id,
        })
        if (expanded && subChildren.length > 0) {
          const nextVisited = new Set(visited)
          nextVisited.add(folder.id)
          pushFsSubfolders(folder.id, branchPrefix, depth + 1, [...ancestorHasNext, !isLast], nextVisited)
        }
      })
    }

    const desktopSubfolders = getChildFolders(FS_FOLDER_ID.DESKTOP)
    const desktopExpanded = expandedKeys.has('root:desktop')
    rows.push({
      rowKey: 'root:desktop',
      id: 'desktop',
      label: getTreeLabel('desktop'),
      iconSrc: '/icons/computer-display-small.png',
      depth: 0,
      hasChildren: true,
      expanded: desktopExpanded,
      isLast: true,
      ancestorHasNext: [],
      realFolderId: FS_FOLDER_ID.DESKTOP,
    })

    if (desktopExpanded) {
      const desktopTopCount = 2 + desktopSubfolders.length
      const computerExpanded = expandedKeys.has('root:computer')
      rows.push({
        rowKey: 'root:computer',
        id: 'computer',
        label: getTreeLabel('computer'),
        iconSrc: '/icons/computer-small.png',
        depth: 1,
        hasChildren: true,
        expanded: computerExpanded,
        isLast: false,
        ancestorHasNext: [false],
      })

      if (computerExpanded) {
        const cChildren = getChildFolders(FS_FOLDER_ID.C_DRIVE)
        const cRowKey = `branch:${FS_FOLDER_ID.C_DRIVE}`
        const cExpanded = expandedKeys.has(cRowKey)

        rows.push({
          rowKey: 'root:floppy',
          id: 'floppy',
          label: getTreeLabel('floppy'),
          iconSrc: '/icons/diskette.png',
          depth: 2,
          hasChildren: false,
          expanded: false,
          isLast: false,
          ancestorHasNext: [false, true],
        })

        rows.push({
          rowKey: cRowKey,
          id: FS_FOLDER_ID.C_DRIVE,
          label: getTreeLabel(FS_FOLDER_ID.C_DRIVE),
          iconSrc: '/icons/disk.png',
          depth: 2,
          hasChildren: cChildren.length > 0,
          expanded: cExpanded,
          isLast: false,
          ancestorHasNext: [false, true],
          realFolderId: FS_FOLDER_ID.C_DRIVE,
        })

        if (cExpanded && cChildren.length > 0) {
          pushFsSubfolders(
            FS_FOLDER_ID.C_DRIVE,
            'c',
            3,
            [false, true, true],
            new Set([FS_FOLDER_ID.C_DRIVE]),
          )
        }

        rows.push({
          rowKey: 'root:control-panel',
          id: 'control-panel',
          label: getTreeLabel('control-panel'),
          iconSrc: '/icons/control-panel.png',
          depth: 2,
          hasChildren: false,
          expanded: false,
          isLast: false,
          ancestorHasNext: [false, true],
        })

        rows.push({
          rowKey: 'root:printers',
          id: 'printers',
          label: getTreeLabel('printers'),
          iconSrc: '/icons/folder-printers-small.png',
          depth: 2,
          hasChildren: false,
          expanded: false,
          isLast: true,
          ancestorHasNext: [false, true],
        })
      }

      const trashIsLast = desktopSubfolders.length === 0
      rows.push({
        rowKey: 'root:trash',
        id: FS_FOLDER_ID.TRASH,
        label: getTreeLabel(FS_FOLDER_ID.TRASH),
        iconSrc: '/icons/recycle-bin-small.png',
        depth: 1,
        hasChildren: false,
        expanded: false,
        isLast: trashIsLast,
        ancestorHasNext: [false],
        isTrash: true,
      })

      desktopSubfolders.forEach((folder, idx) => {
        const isLast = idx + 2 === desktopTopCount - 1
        const subChildren = getChildFolders(folder.id)
        const rowKey = `desk:${folder.id}`
        const expanded = expandedKeys.has(rowKey)
        rows.push({
          rowKey,
          id: folder.id,
          label: folder.name,
          iconSrc: '/icons/folder.png',
          depth: 1,
          hasChildren: subChildren.length > 0,
          expanded,
          isLast,
          ancestorHasNext: [false],
          realFolderId: folder.id,
        })
        if (expanded && subChildren.length > 0) {
          pushFsSubfolders(folder.id, 'desk', 2, [false, !isLast], new Set([folder.id]))
        }
      })
    }

    return rows
  }, [expandedKeys, getChildFolders, getTreeLabel])

  const typeLabelForNode = useCallback(
    (node: FsNode): string => t(fsNodeTypeKey(node)),
    [t],
  )

  // Right pane entries for selected tree node
  const rightEntries = useMemo<RightEntry[]>(() => {
    if (selectedTreeId === 'desktop') {
      const desktopFs = listChildren(FS_FOLDER_ID.DESKTOP).map<RightEntry>((node) => ({
        kind: 'fs',
        key: node.id,
        node,
        iconSrc: iconSrcForFsNode(node),
        typeLabel: typeLabelForNode(node),
      }))
      return [
        {
          kind: 'virtual',
          key: 'v:computer',
          label: t('app.computer.title'),
          iconSrc: '/icons/computer.png',
          typeLabel: t('explorer.type.systemFolder'),
          targetTreeId: 'computer',
        },
        {
          kind: 'virtual',
          key: 'v:trash',
          label: t('app.recycle.title'),
          iconSrc: '/icons/recycle-bin.png',
          typeLabel: t('explorer.type.systemFolder'),
          targetTreeId: FS_FOLDER_ID.TRASH,
        },
        ...desktopFs,
      ]
    }

    if (selectedTreeId === 'computer') {
      return [
        {
          kind: 'virtual',
          key: 'v:floppy',
          label: t('computer.floppy'),
          iconSrc: '/icons/diskette.png',
          typeLabel: t('explorer.type.floppy'),
          targetTreeId: 'floppy',
        },
        {
          kind: 'virtual',
          key: 'v:drive-c',
          label: t('computer.driveC'),
          iconSrc: '/icons/disk.png',
          typeLabel: t('explorer.type.localDisk'),
          targetTreeId: FS_FOLDER_ID.C_DRIVE,
        },
        {
          kind: 'virtual',
          key: 'v:control-panel',
          label: t('computer.controlPanel'),
          iconSrc: '/icons/control-panel.png',
          typeLabel: t('explorer.type.systemFolder'),
          targetTreeId: 'control-panel',
        },
        {
          kind: 'virtual',
          key: 'v:printers',
          label: t('computer.printers'),
          iconSrc: '/icons/folder-printers.png',
          typeLabel: t('explorer.type.systemFolder'),
          targetTreeId: 'printers',
        },
      ]
    }

    if (selectedTreeId === 'control-panel') {
      return CONTROL_PANEL_APPLETS.map<RightEntry>((applet) => ({
        kind: 'virtual',
        key: `v:cp:${applet.id}`,
        label: t(applet.labelKey),
        iconSrc: applet.iconSrc,
        typeLabel: t('explorer.type.controlPanelItem'),
        targetAppId: applet.targetAppId,
      }))
    }

    if (selectedTreeId === 'printers' || selectedTreeId === 'floppy') {
      return []
    }

    return listChildren(selectedTreeId).map<RightEntry>((node) => ({
      kind: 'fs',
      key: node.id,
      node,
      iconSrc: iconSrcForFsNode(node),
      typeLabel: typeLabelForNode(node),
    }))
  }, [listChildren, selectedTreeId, t, typeLabelForNode])

  const selectedFsNodes = useMemo(
    () =>
      rightEntries
        .filter((e): e is Extract<RightEntry, { kind: 'fs' }> => e.kind === 'fs' && selectedKeys.has(e.key))
        .map((e) => e.node),
    [rightEntries, selectedKeys],
  )

  const applyTreeSelection = useCallback(
    (targetId: TreeNodeId) => {
      setSelectedTreeId(targetId)
      setSelectedKeys(new Set())
      setFocusedKey(null)
      setContextMenu(null)
      // Auto-expand ancestor path in tree
      setExpandedKeys((prev) => {
        const next = new Set(prev)
        next.add('root:desktop')
        if (
          targetId === 'computer' ||
          targetId === 'control-panel' ||
          targetId === 'printers' ||
          targetId === FS_FOLDER_ID.C_DRIVE
        ) {
          next.add('root:computer')
        }
        if (nodes[targetId]) {
          next.add('root:computer')
          next.add(`branch:${FS_FOLDER_ID.C_DRIVE}`)
          let cursor = nodes[targetId]?.parentId ?? null
          while (cursor) {
            next.add(`c:${cursor}`)
            cursor = nodes[cursor]?.parentId ?? null
          }
        }
        return next
      })
    },
    [nodes],
  )

  const navigateToTree = useCallback(
    (targetId: TreeNodeId) => {
      if (targetId === 'floppy') {
        playSound('chord')
        return
      }
      applyTreeSelection(targetId)
      setNavHistory((prev) => {
        if (prev.stack[prev.index] === targetId) return prev
        const nextStack = [...prev.stack.slice(0, prev.index + 1), targetId]
        return { stack: nextStack, index: nextStack.length - 1 }
      })
    },
    [applyTreeSelection],
  )

  const canGoBack = navHistory.index > 0
  const canGoForward = navHistory.index < navHistory.stack.length - 1

  const jumpToHistoryIndex = useCallback(
    (nextIdx: number) => {
      const target = navHistory.stack[nextIdx]
      if (!target) return
      setNavHistory((prev) => ({ ...prev, index: nextIdx }))
      applyTreeSelection(target)
    },
    [applyTreeSelection, navHistory.stack],
  )

  const goBack = useCallback(() => {
    if (!canGoBack) return
    jumpToHistoryIndex(navHistory.index - 1)
  }, [canGoBack, jumpToHistoryIndex, navHistory.index])

  const goForward = useCallback(() => {
    if (!canGoForward) return
    jumpToHistoryIndex(navHistory.index + 1)
  }, [canGoForward, jumpToHistoryIndex, navHistory.index])

  const backMenuItems = useMemo<RebarMenuItem[]>(
    () =>
      navHistory.stack
        .slice(0, navHistory.index)
        .map((id, idx) => ({
          key: `back-${idx}-${id}`,
          label: getTreeLabel(id),
          onSelect: () => jumpToHistoryIndex(idx),
        }))
        .reverse(),
    [getTreeLabel, jumpToHistoryIndex, navHistory.index, navHistory.stack],
  )

  const forwardMenuItems = useMemo<RebarMenuItem[]>(
    () =>
      navHistory.stack.slice(navHistory.index + 1).map((id, offset) => {
        const idx = navHistory.index + 1 + offset
        return {
          key: `fwd-${idx}-${id}`,
          label: getTreeLabel(id),
          onSelect: () => jumpToHistoryIndex(idx),
        }
      }),
    [getTreeLabel, jumpToHistoryIndex, navHistory.index, navHistory.stack],
  )

  const viewsMenuItems = useMemo<RebarMenuItem[]>(
    () => [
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
    ],
    [t, viewMode],
  )

  const cycleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === 'large' ? 'small' : prev === 'small' ? 'details' : 'large'))
  }, [])

  const openProperties = useCallback(() => {
    if (selectedTreeId === 'desktop') {
      openApp('display-properties')
    } else {
      openApp('system-properties')
    }
  }, [openApp, selectedTreeId])

  const toggleExpand = useCallback((rowKey: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(rowKey)) next.delete(rowKey)
      else next.add(rowKey)
      return next
    })
  }, [])

  const goUp = useCallback(() => {
    if (selectedTreeId === 'desktop') return
    if (selectedTreeId === 'computer' || selectedTreeId === FS_FOLDER_ID.TRASH) {
      navigateToTree('desktop')
      return
    }
    if (
      selectedTreeId === 'control-panel' ||
      selectedTreeId === 'printers' ||
      selectedTreeId === FS_FOLDER_ID.C_DRIVE
    ) {
      navigateToTree('computer')
      return
    }
    const node = nodes[selectedTreeId]
    if (node?.parentId) {
      if (node.parentId === FS_FOLDER_ID.DESKTOP) navigateToTree('desktop')
      else navigateToTree(node.parentId)
    } else {
      navigateToTree('computer')
    }
  }, [navigateToTree, nodes, selectedTreeId])

  const openEntry = useCallback(
    (entry: RightEntry) => {
      if (entry.kind === 'virtual') {
        if (entry.targetAppId) {
          openApp(entry.targetAppId)
        } else if (entry.targetTreeId) {
          navigateToTree(entry.targetTreeId)
        }
        return
      }
      if (selectedTreeId === FS_FOLDER_ID.TRASH) return
      if (entry.node.kind === 'folder') {
        navigateToTree(entry.node.id)
      } else {
        openFsNode(entry.node.id)
      }
    },
    [navigateToTree, openApp, openFsNode, selectedTreeId],
  )

  const handleCut = useCallback(() => {
    if (selectedTreeId === FS_FOLDER_ID.TRASH) return
    const ids = selectedFsNodes.map((n) => n.id)
    if (ids.length === 0) return
    setFsClipboard('cut', ids)
  }, [selectedFsNodes, selectedTreeId])

  const handleCopy = useCallback(() => {
    if (selectedTreeId === FS_FOLDER_ID.TRASH) return
    const ids = selectedFsNodes.map((n) => n.id)
    if (ids.length === 0) return
    setFsClipboard('copy', ids)
  }, [selectedFsNodes, selectedTreeId])

  const canPaste = Boolean(clipboard && clipboard.nodeIds.length > 0 && activeRealFolderId)

  const handlePaste = useCallback(() => {
    if (!clipboard || !activeRealFolderId) return
    if (clipboard.mode === 'cut') {
      let anyMoved = false
      for (const id of clipboard.nodeIds) {
        const node = readNode(id)
        if (!node) continue
        if (node.parentId === activeRealFolderId) continue
        if (moveNode(id, activeRealFolderId)) anyMoved = true
      }
      clearFsClipboard()
      if (anyMoved) setSelectedKeys(new Set())
      return
    }
    const pastedIds: string[] = []
    for (const id of clipboard.nodeIds) {
      const created = copyNode(id, activeRealFolderId, locale)
      if (created) pastedIds.push(created.id)
    }
    if (pastedIds.length > 0) {
      setSelectedKeys(new Set(pastedIds))
      setFocusedKey(pastedIds[0])
    }
  }, [activeRealFolderId, clipboard, copyNode, locale, moveNode, readNode])

  const handleDelete = useCallback(() => {
    if (selectedFsNodes.length === 0) return
    if (selectedTreeId === FS_FOLDER_ID.TRASH) {
      emptyTrash()
      setSelectedKeys(new Set())
      return
    }
    for (const node of selectedFsNodes) {
      moveToTrash(node.id)
    }
    playSound('chimes')
    setSelectedKeys(new Set())
  }, [emptyTrash, moveToTrash, selectedFsNodes, selectedTreeId])

  const handleRename = useCallback(() => {
    if (selectedFsNodes.length !== 1 || selectedTreeId === FS_FOLDER_ID.TRASH) return
    setRenameTargetId(selectedFsNodes[0].id)
  }, [selectedFsNodes, selectedTreeId])

  const handleNewFolder = useCallback(() => {
    if (!activeRealFolderId) return
    const created = createFolder(
      activeRealFolderId,
      locale === 'ko' ? '새 폴더' : 'New Folder',
    )
    if (created) {
      setSelectedKeys(new Set([created.id]))
      setFocusedKey(created.id)
    }
  }, [activeRealFolderId, createFolder, locale])

  const handleNewTextDoc = useCallback(() => {
    if (!activeRealFolderId) return
    const created = createFile({
      parentId: activeRealFolderId,
      name: locale === 'ko' ? '새 텍스트 문서.txt' : 'New Text Document.txt',
      kind: 'text',
      content: '',
    })
    if (created) {
      setSelectedKeys(new Set([created.id]))
      setFocusedKey(created.id)
    }
  }, [activeRealFolderId, createFile, locale])

  const selectAll = useCallback(() => {
    setSelectedKeys(new Set(rightEntries.map((e) => e.key)))
  }, [rightEntries])

  const invertSelection = useCallback(() => {
    setSelectedKeys((prev) => {
      const next = new Set<string>()
      for (const entry of rightEntries) {
        if (!prev.has(entry.key)) next.add(entry.key)
      }
      return next
    })
  }, [rightEntries])

  const selectSingleKey = useCallback((key: string, additive: boolean) => {
    setSelectedKeys((prev) => {
      if (!additive) return new Set([key])
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const mod = event.ctrlKey || event.metaKey
      if (mod && !event.altKey) {
        const k = event.key.toLowerCase()
        if (k === 'a') {
          event.preventDefault()
          selectAll()
          return
        }
        if (k === 'x') {
          event.preventDefault()
          handleCut()
          return
        }
        if (k === 'c') {
          event.preventDefault()
          handleCopy()
          return
        }
        if (k === 'v') {
          event.preventDefault()
          handlePaste()
          return
        }
        if (k === 'z' && canUndo) {
          event.preventDefault()
          undo()
          setSelectedKeys(new Set())
          return
        }
      }

      if (!event.altKey && !event.metaKey && isNavDirection(event.key)) {
        const el = rightViewRef.current
        if (!el) return
        event.preventDefault()
        const viewRect = el.getBoundingClientRect()
        const buttons = Array.from(el.querySelectorAll<HTMLElement>('[data-exp-item-key]'))
        const items: SpatialItem<string>[] = []
        for (const btn of buttons) {
          const key = btn.dataset.expItemKey
          if (!key) continue
          const br = btn.getBoundingClientRect()
          items.push({
            id: key,
            cx: br.left - viewRect.left + el.scrollLeft + br.width / 2,
            cy: br.top - viewRect.top + el.scrollTop + br.height / 2,
          })
        }
        const nextKey = findSpatialNeighbor(items, focusedKey, event.key)
        if (nextKey) {
          setFocusedKey(nextKey)
          if (!event.ctrlKey) selectSingleKey(nextKey, false)
          const target = el.querySelector<HTMLElement>(
            `[data-exp-item-key="${CSS.escape(nextKey)}"]`,
          )
          target?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }
        return
      }

      if (event.ctrlKey || event.altKey || event.metaKey) return
      if (event.key === 'Backspace') {
        event.preventDefault()
        goUp()
        return
      }
      if (event.key === 'Delete' && selectedFsNodes.length > 0) {
        event.preventDefault()
        handleDelete()
        return
      }
      if (event.key === 'F2' && selectedFsNodes.length === 1) {
        event.preventDefault()
        handleRename()
        return
      }
      if (event.key === 'Enter') {
        const chosen = rightEntries.filter((e) => selectedKeys.has(e.key))
        if (chosen.length > 0) {
          event.preventDefault()
          for (const item of chosen) openEntry(item)
        }
      }
    },
    [
      canUndo,
      focusedKey,
      goUp,
      handleCopy,
      handleCut,
      handleDelete,
      handlePaste,
      handleRename,
      openEntry,
      rightEntries,
      selectAll,
      selectSingleKey,
      selectedFsNodes.length,
      selectedKeys,
      undo,
    ],
  )

  const layoutKey =
    selectedTreeId === 'computer'
      ? '__my_computer__'
      : selectedTreeId === 'control-panel'
        ? '__control_panel__'
        : selectedTreeId === 'printers'
          ? '__printers__'
          : selectedTreeId === 'desktop'
            ? '__explorer_desktop__'
            : selectedTreeId
  const rightEntryKeys = useMemo(() => rightEntries.map((entry) => entry.key), [rightEntries])
  const autoArrange = iconLayout[layoutKey]?.autoArrange ?? false

  const resolvedPositions = useMemo<Record<string, IconPoint>>(() => {
    if (viewMode !== 'large') return {}
    const width = rightViewWidth || 280
    const slot = iconLayout[layoutKey] ?? { autoArrange: false, positions: {} }
    const keySet = new Set(rightEntryKeys)
    const kept: Record<string, IconPoint> = {}
    for (const [id, point] of Object.entries(slot.positions)) {
      if (keySet.has(id)) kept[id] = point
    }
    if (slot.autoArrange) {
      return gridPositions(orderByPosition(rightEntryKeys, kept), width)
    }
    const positions: Record<string, IconPoint> = { ...kept }
    const used = Object.values(positions)
    for (const key of rightEntryKeys) {
      if (!positions[key]) {
        const point = nextFreePoint(used, width)
        positions[key] = point
        used.push(point)
      }
    }
    return positions
  }, [iconLayout, layoutKey, rightEntryKeys, rightViewWidth, viewMode])

  useLayoutEffect(() => {
    const el = rightViewRef.current
    if (!el) return
    const measure = () => setRightViewWidth(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [selectedTreeId, showAllFolders, viewMode])

  useEffect(() => {
    if (viewMode !== 'large' || rightViewWidth <= 0) return
    const slot = iconLayout[layoutKey]
    if (slot && sameIconPositions(slot.positions, resolvedPositions)) return
    saveIconLayout({
      ...iconLayout,
      [layoutKey]: { autoArrange, positions: resolvedPositions },
    })
  }, [autoArrange, iconLayout, layoutKey, resolvedPositions, rightViewWidth, viewMode])

  const arrangeByName = useCallback(() => {
    if (viewMode !== 'large' || rightViewWidth <= 0) return
    setIconLayout((prev) => {
      const slot = prev[layoutKey] ?? { autoArrange: false, positions: {} }
      const next = {
        ...prev,
        [layoutKey]: { ...slot, positions: gridPositions(rightEntryKeys, rightViewWidth) },
      }
      saveIconLayout(next)
      return next
    })
  }, [layoutKey, rightEntryKeys, rightViewWidth, viewMode])

  const toggleAutoArrange = useCallback(() => {
    if (viewMode !== 'large' || rightViewWidth <= 0) return
    setIconLayout((prev) => {
      const slot = prev[layoutKey] ?? { autoArrange: false, positions: {} }
      const enabled = !slot.autoArrange
      const next = {
        ...prev,
        [layoutKey]: {
          autoArrange: enabled,
          positions: enabled
            ? gridPositions(orderByPosition(rightEntryKeys, slot.positions), rightViewWidth)
            : slot.positions,
        },
      }
      saveIconLayout(next)
      return next
    })
  }, [layoutKey, rightEntryKeys, rightViewWidth, viewMode])

  const lineUpIcons = useCallback(() => {
    if (viewMode !== 'large' || rightViewWidth <= 0 || autoArrange) return
    setIconLayout((prev) => {
      const slot = prev[layoutKey] ?? { autoArrange: false, positions: {} }
      const next = {
        ...prev,
        [layoutKey]: {
          autoArrange: false,
          positions: lineUpPositions(rightEntryKeys, slot.positions, rightViewWidth),
        },
      }
      saveIconLayout(next)
      return next
    })
  }, [autoArrange, layoutKey, rightEntryKeys, rightViewWidth, viewMode])

  const placeInsideRightView = (
    clientX: number,
    clientY: number,
    drag: {
      key: string
      keys: string[]
      startX: number
      startY: number
      offsetX: number
      offsetY: number
    },
  ): boolean => {
    if (viewMode !== 'large') return false
    const view = rightViewRef.current
    const canvas = rightCanvasRef.current
    if (!view || !canvas) return false
    const hit = document.elementFromPoint(clientX, clientY)
    if (!hit || !view.contains(hit)) return false
    const rect = canvas.getBoundingClientRect()
    const dx = clientX - drag.startX
    const dy = clientY - drag.startY
    const point: IconPoint = {
      x: Math.min(2000, Math.max(0, Math.round(clientX - drag.offsetX - rect.left))),
      y: Math.min(2000, Math.max(0, Math.round(clientY - drag.offsetY - rect.top))),
    }
    const width = rightViewWidth || view.clientWidth
    setIconLayout((prev) => {
      const current = prev[layoutKey] ?? { autoArrange: false, positions: {} }
      let positions: Record<string, IconPoint>
      if (current.autoArrange) {
        positions = gridPositions(
          reorderToCell(rightEntryKeys, current.positions, drag.key, point, width),
          width,
        )
      } else if (drag.keys.length > 1) {
        positions = { ...current.positions }
        for (const id of drag.keys) {
          const orig = current.positions[id] ?? resolvedPositions[id] ?? { x: 0, y: 0 }
          positions[id] = {
            x: Math.min(2000, Math.max(0, Math.round(orig.x + dx))),
            y: Math.min(2000, Math.max(0, Math.round(orig.y + dy))),
          }
        }
      } else {
        positions = { ...current.positions, [drag.key]: point }
      }
      const next = { ...prev, [layoutKey]: { ...current, positions } }
      saveIconLayout(next)
      return next
    })
    return true
  }

  const shortcutPayloadForVirtual = (
    entry: Extract<RightEntry, { kind: 'virtual' }>,
  ): ShortcutPayload => {
    if (entry.targetAppId) {
      return { iconSrc: entry.iconSrc, targetAppId: entry.targetAppId }
    }
    if (entry.targetTreeId === 'floppy') {
      return { iconSrc: entry.iconSrc, special: 'floppy' }
    }
    if (entry.targetTreeId === FS_FOLDER_ID.C_DRIVE) {
      return { iconSrc: entry.iconSrc, folderId: FS_FOLDER_ID.C_DRIVE }
    }
    if (entry.targetTreeId === 'control-panel') {
      return { iconSrc: entry.iconSrc, targetAppId: 'control-panel' }
    }
    if (entry.targetTreeId === 'printers') {
      return { iconSrc: entry.iconSrc, targetAppId: 'printers' }
    }
    if (entry.targetTreeId === FS_FOLDER_ID.TRASH) {
      return { iconSrc: entry.iconSrc, targetAppId: 'recycle' }
    }
    return { iconSrc: entry.iconSrc, targetAppId: 'computer' }
  }

  // File & virtual item drag from right pane -> free canvas / left tree / subfolders / Desktop / Recycle Bin
  const handleItemPointerDown = (entry: RightEntry, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    event.stopPropagation()
    shellRef.current?.focus()
    setContextMenu(null)
    setFocusedKey(entry.key)
    const additive = event.ctrlKey || event.metaKey
    if (additive) {
      selectSingleKey(entry.key, true)
      return
    }
    const alreadySelected = selectedKeys.has(entry.key)
    if (!alreadySelected) {
      selectSingleKey(entry.key, false)
    }

    const dragKeys = alreadySelected
      ? rightEntries.filter((e) => e.kind === entry.kind && selectedKeys.has(e.key)).map((e) => e.key)
      : [entry.key]

    const rect = event.currentTarget.getBoundingClientRect()
    const ghostOffsets: Record<string, { x: number; y: number }> = {}
    const viewEl = rightViewRef.current
    if (viewEl) {
      for (const id of dragKeys) {
        const btn = viewEl.querySelector<HTMLElement>(
          `[data-exp-item-key="${CSS.escape(id)}"]`,
        )
        const r = btn?.getBoundingClientRect() ?? rect
        ghostOffsets[id] = { x: r.left - event.clientX, y: r.top - event.clientY }
      }
    } else {
      ghostOffsets[entry.key] = { x: rect.left - event.clientX, y: rect.top - event.clientY }
    }

    fileDragRef.current = {
      kind: entry.kind,
      key: entry.key,
      keys: dragKeys,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      ghostOffsets,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleItemPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = fileDragRef.current
    if (!drag) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) < 5) return
    drag.moved = true
    const dragProbeId = drag.kind === 'fs' ? drag.key : '__shortcut_source__'
    const drop = readFsPointerDrop(event.clientX, event.clientY, dragProbeId)
    if (drop.kind === 'folder' && drop.id !== activeRealFolderId) {
      paintFsDropHighlight(event.clientX, event.clientY, drop)
      document.querySelectorAll('.w95-desktop-icon--drop-target').forEach((el) => {
        el.classList.remove('w95-desktop-icon--drop-target')
      })
      const hit = document.elementFromPoint(event.clientX, event.clientY)
      const icon = hit?.closest<HTMLElement>('.w95-desktop-icon[data-desktop-drop]')
      if (icon && icon.dataset.fsId === drop.id) {
        icon.classList.add('w95-desktop-icon--drop-target')
      }
    } else {
      clearFsDropHighlight()
      document.querySelectorAll('.w95-desktop-icon--drop-target').forEach((el) => {
        el.classList.remove('w95-desktop-icon--drop-target')
      })
    }
    setDragGhosts(
      drag.keys.flatMap((id) => {
        const entry = rightEntries.find((item) => item.key === id)
        if (!entry) return []
        const off = drag.ghostOffsets[id] ?? { x: -drag.offsetX, y: -drag.offsetY }
        return [
          {
            key: id,
            iconSrc: entry.iconSrc,
            name: entry.kind === 'fs' ? entry.node.name : entry.label,
            x: event.clientX + off.x,
            y: event.clientY + off.y,
          },
        ]
      }),
    )
  }

  const handleItemPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = fileDragRef.current
    fileDragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    clearFsDropHighlight()
    document.querySelectorAll('.w95-desktop-icon--drop-target').forEach((el) => {
      el.classList.remove('w95-desktop-icon--drop-target')
    })
    setDragGhosts([])
    if (!drag) return
    if (!drag.moved) {
      if (!(event.ctrlKey || event.metaKey)) {
        selectSingleKey(drag.key, false)
      }
      return
    }

    if (drag.kind === 'virtual') {
      const drop = readFsPointerDrop(event.clientX, event.clientY, '__shortcut_source__')
      const hit = document.elementFromPoint(event.clientX, event.clientY)
      const insideRightView = Boolean(hit && rightViewRef.current?.contains(hit))
      if (drop.kind === 'folder' && drop.id !== activeRealFolderId && !insideRightView) {
        const entries = drag.keys
          .map((id) => rightEntries.find((e) => e.key === id))
          .filter((e): e is Extract<RightEntry, { kind: 'virtual' }> => e?.kind === 'virtual')
        if (entries.length > 0) {
          setPendingShortcut({ targetFolderId: drop.id, entries })
        }
        return
      }
      if (placeInsideRightView(event.clientX, event.clientY, drag)) return
      const targetFolderId = readShortcutDropFolder(event.clientX, event.clientY)
      if (targetFolderId && targetFolderId !== activeRealFolderId) {
        const entries = drag.keys
          .map((id) => rightEntries.find((e) => e.key === id))
          .filter((e): e is Extract<RightEntry, { kind: 'virtual' }> => e?.kind === 'virtual')
        if (entries.length > 0) {
          setPendingShortcut({ targetFolderId, entries })
        }
      }
      return
    }

    const drop = readFsPointerDrop(event.clientX, event.clientY, drag.key)
    if (drop.kind === 'self') {
      const name = readNode(drag.key)?.name
      if (name) setMoveErrorName(name)
      return
    }
    if (drop.kind === 'recycle' && selectedTreeId !== FS_FOLDER_ID.TRASH) {
      for (const id of drag.keys) moveToTrash(id)
      playSound('chimes')
      setSelectedKeys(new Set())
      return
    }
    if (drop.kind === 'folder' && drop.id !== activeRealFolderId) {
      let movedAny = false
      for (const id of drag.keys) {
        if (moveNode(id, drop.id)) movedAny = true
      }
      if (movedAny) setSelectedKeys(new Set())
      return
    }
    if (placeInsideRightView(event.clientX, event.clientY, drag)) return

    const hit = document.elementFromPoint(event.clientX, event.clientY)
    if (hit?.closest('.w95-workspace') && !hit.closest('.w95-window')) {
      let movedAny = false
      for (const id of drag.keys) {
        if (moveNode(id, FS_FOLDER_ID.DESKTOP)) movedAny = true
      }
      if (movedAny) setSelectedKeys(new Set())
    }
  }

  // Right pane empty-space marquee selection
  const handleRightViewPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-exp-item-key]')) return
    shellRef.current?.focus()
    setContextMenu(null)
    if (!(event.ctrlKey || event.metaKey)) {
      setSelectedKeys(new Set())
    }
    const el = rightViewRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    marqueeOriginRef.current = {
      x: event.clientX - rect.left + el.scrollLeft,
      y: event.clientY - rect.top + el.scrollTop,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleRightViewPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const origin = marqueeOriginRef.current
    const el = rightViewRef.current
    if (!origin || !el) return
    const rect = el.getBoundingClientRect()
    const curX = Math.max(0, Math.min(el.scrollWidth, event.clientX - rect.left + el.scrollLeft))
    const curY = Math.max(0, Math.min(el.scrollHeight, event.clientY - rect.top + el.scrollTop))
    const x = Math.min(origin.x, curX)
    const y = Math.min(origin.y, curY)
    const width = Math.abs(curX - origin.x)
    const height = Math.abs(curY - origin.y)
    if (width < 3 && height < 3) return
    setMarquee({ x, y, width, height })

    const nextSelected = new Set<string>()
    const buttons = el.querySelectorAll<HTMLElement>('[data-exp-item-key]')
    for (const btn of buttons) {
      const key = btn.dataset.expItemKey
      if (!key) continue
      const br = btn.getBoundingClientRect()
      const bx = br.left - rect.left + el.scrollLeft
      const by = br.top - rect.top + el.scrollTop
      if (bx < x + width && bx + br.width > x && by < y + height && by + br.height > y) {
        nextSelected.add(key)
      }
    }
    setSelectedKeys(nextSelected)
  }

  const handleRightViewPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    marqueeOriginRef.current = null
    setMarquee(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleRightContextMenu = (event: MouseEvent<HTMLElement>, targetNodeId: string | null) => {
    event.preventDefault()
    event.stopPropagation()
    shellRef.current?.focus()
    if (targetNodeId && !selectedKeys.has(targetNodeId)) {
      setSelectedKeys(new Set([targetNodeId]))
      setFocusedKey(targetNodeId)
    }
    setContextMenu({ x: event.clientX, y: event.clientY, targetNodeId })
  }

  const getTreeIcon = useCallback(
    (id: TreeNodeId): string => {
      if (id === 'desktop') return '/icons/computer-display-small.png'
      if (id === 'computer') return '/icons/computer-small.png'
      if (id === 'floppy') return '/icons/diskette.png'
      if (id === 'control-panel') return '/icons/control-panel.png'
      if (id === 'printers') return '/icons/folder-printers-small.png'
      if (id === FS_FOLDER_ID.TRASH) return '/icons/recycle-bin.png'
      if (id === FS_FOLDER_ID.C_DRIVE) return '/icons/disk.png'
      return '/icons/folder.png'
    },
    [],
  )

  const getAddressDisplay = useCallback(
    (id: TreeNodeId): string => {
      if (id === 'desktop') return getTreeLabel('desktop')
      if (id === 'computer') return getTreeLabel('computer')
      if (id === 'control-panel') return getTreeLabel('control-panel')
      if (id === 'printers') return getTreeLabel('printers')
      if (id === FS_FOLDER_ID.TRASH) return getTreeLabel(FS_FOLDER_ID.TRASH)
      if (id === FS_FOLDER_ID.C_DRIVE) return 'C:\\'
      if (nodes[id]) return formatPathLabel(id, nodes)
      return getTreeLabel(id)
    },
    [getTreeLabel, nodes],
  )

  const toolbarLocations = useMemo(
    () => [
      { value: 'desktop', label: getTreeLabel('desktop'), iconSrc: getTreeIcon('desktop') },
      { value: 'computer', label: getTreeLabel('computer'), iconSrc: getTreeIcon('computer') },
      {
        value: FS_FOLDER_ID.C_DRIVE,
        label: 'C:\\',
        iconSrc: getTreeIcon(FS_FOLDER_ID.C_DRIVE),
      },
      {
        value: FS_FOLDER_ID.MY_DOCUMENTS,
        label: formatPathLabel(FS_FOLDER_ID.MY_DOCUMENTS, nodes),
        iconSrc: getTreeIcon(FS_FOLDER_ID.MY_DOCUMENTS),
      },
      {
        value: FS_FOLDER_ID.WINDOWS,
        label: formatPathLabel(FS_FOLDER_ID.WINDOWS, nodes),
        iconSrc: getTreeIcon(FS_FOLDER_ID.WINDOWS),
      },
      {
        value: 'control-panel',
        label: getTreeLabel('control-panel'),
        iconSrc: getTreeIcon('control-panel'),
      },
      {
        value: FS_FOLDER_ID.TRASH,
        label: getTreeLabel(FS_FOLDER_ID.TRASH),
        iconSrc: getTreeIcon(FS_FOLDER_ID.TRASH),
      },
      ...(![
        'desktop',
        'computer',
        FS_FOLDER_ID.C_DRIVE,
        FS_FOLDER_ID.MY_DOCUMENTS,
        FS_FOLDER_ID.WINDOWS,
        'control-panel',
        FS_FOLDER_ID.TRASH,
      ].includes(selectedTreeId)
        ? [
            {
              value: selectedTreeId,
              label: getAddressDisplay(selectedTreeId),
              iconSrc: getTreeIcon(selectedTreeId),
            },
          ]
        : []),
    ],
    [getAddressDisplay, getTreeIcon, getTreeLabel, nodes, selectedTreeId],
  )

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          {
            label: t('ctx.newFolder'),
            disabled: !activeRealFolderId,
            onSelect: handleNewFolder,
          },
          {
            label: t('ctx.newTextDoc'),
            disabled: !activeRealFolderId,
            onSelect: handleNewTextDoc,
          },
          { type: 'divider' },
          {
            label: t('menu.open'),
            disabled: selectedKeys.size === 0,
            onSelect: () => {
              const first = rightEntries.find((e) => selectedKeys.has(e.key))
              if (first) openEntry(first)
            },
          },
          {
            label: t('ctx.delete'),
            shortcut: 'Del',
            disabled: selectedFsNodes.length === 0,
            onSelect: handleDelete,
          },
          {
            label: t('ctx.rename'),
            shortcut: 'F2',
            disabled: selectedFsNodes.length !== 1 || selectedTreeId === FS_FOLDER_ID.TRASH,
            onSelect: handleRename,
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
              if (undo()) setSelectedKeys(new Set())
            },
          },
          { type: 'divider' },
          {
            label: t('menu.cut'),
            shortcut: 'Ctrl+X',
            disabled: selectedFsNodes.length === 0 || selectedTreeId === FS_FOLDER_ID.TRASH,
            onSelect: handleCut,
          },
          {
            label: t('menu.copy'),
            shortcut: 'Ctrl+C',
            disabled: selectedFsNodes.length === 0 || selectedTreeId === FS_FOLDER_ID.TRASH,
            onSelect: handleCopy,
          },
          {
            label: t('menu.paste'),
            shortcut: 'Ctrl+V',
            disabled: !canPaste,
            onSelect: handlePaste,
          },
          { type: 'divider' },
          { label: t('menu.selectAll'), shortcut: 'Ctrl+A', onSelect: selectAll },
          { label: t('menu.invertSelection'), onSelect: invertSelection },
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
            label: t('explorer.allFolders'),
            checked: showAllFolders,
            onSelect: () => setShowAllFolders((v) => !v),
          },
          {
            label: t('menu.statusBar'),
            checked: showStatusBar,
            onSelect: () => setShowStatusBar((v) => !v),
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
            label: t('ctx.arrangeIcons'),
            disabled: viewMode !== 'large',
            onSelect: arrangeByName,
          },
          {
            label: t('ctx.autoArrange'),
            checked: autoArrange,
            disabled: viewMode !== 'large',
            onSelect: toggleAutoArrange,
          },
          {
            label: t('ctx.lineUpIcons'),
            disabled: viewMode !== 'large' || autoArrange,
            onSelect: lineUpIcons,
          },
          { type: 'divider' },
          {
            label: t('menu.refresh'),
            shortcut: 'F5',
            onSelect: () => setSelectedKeys(new Set()),
          },
        ],
      },
      {
        id: 'go',
        label: t('explorer.menuGo'),
        items: [
          { label: t('explorer.tbBack'), disabled: !canGoBack, onSelect: goBack },
          { label: t('explorer.tbForward'), disabled: !canGoForward, onSelect: goForward },
          {
            label: t('menu.upOneLevel'),
            disabled: selectedTreeId === 'desktop',
            onSelect: goUp,
          },
          { type: 'divider' },
          {
            label: t('app.computer.title'),
            onSelect: () => navigateToTree('computer'),
          },
          {
            label: t('explorer.tree.desktop'),
            onSelect: () => navigateToTree('desktop'),
          },
        ],
      },
      {
        id: 'favorites',
        label: t('explorer.menuFavorites'),
        items: [
          {
            label: t('app.ie.title'),
            onSelect: () => openApp('internet-explorer'),
          },
          {
            label: formatPathLabel(FS_FOLDER_ID.MY_DOCUMENTS, nodes),
            onSelect: () => navigateToTree(FS_FOLDER_ID.MY_DOCUMENTS),
          },
        ],
      },
      {
        id: 'tools',
        label: t('explorer.tools'),
        items: [
          {
            label: t('start.findFiles'),
            onSelect: () => openApp('find'),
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
      activeRealFolderId,
      arrangeByName,
      autoArrange,
      canGoBack,
      canGoForward,
      canPaste,
      canUndo,
      close,
      goBack,
      goForward,
      goUp,
      handleCopy,
      handleCut,
      handleDelete,
      handleNewFolder,
      handleNewTextDoc,
      handlePaste,
      handleRename,
      invertSelection,
      lineUpIcons,
      navigateToTree,
      nodes,
      openApp,
      openEntry,
      rightEntries,
      selectAll,
      selectedFsNodes.length,
      selectedKeys,
      selectedTreeId,
      showAddressBar,
      showAllFolders,
      showStatusBar,
      showToolbar,
      t,
      toggleAutoArrange,
      undo,
      viewMode,
    ],
  )

  const totalBytes = useMemo(() => {
    const target =
      selectedFsNodes.length > 0
        ? selectedFsNodes
        : rightEntries
            .filter((e): e is Extract<RightEntry, { kind: 'fs' }> => e.kind === 'fs')
            .map((e) => e.node)
    return target.reduce((sum, n) => sum + (n.kind === 'folder' ? 0 : n.size), 0)
  }, [rightEntries, selectedFsNodes])

  const currentAddressText = getAddressDisplay(selectedTreeId)
  const currentAddressIcon = getTreeIcon(selectedTreeId)

  return (
    <div
      ref={shellRef}
      className="w95-shell-app w95-explorer-app"
      tabIndex={-1}
      style={{ outline: 'none' }}
      onKeyDown={handleKeyDown}
    >
      <Win95Rebar>
        {/* Row 1: Shared IE 4.01 Menu Bar + Black 'e' Throbber */}
        <Win95RebarMenubarRow menus={menus} />

      {/* Row 2: Shared IE 4.01 Desktop Update Standard Buttons Toolbar */}
      {showToolbar ? (
        <Win95RebarToolbarRow>
          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="back" />}
            label={t('explorer.tbBack')}
            disabled={!canGoBack}
            menuItems={backMenuItems}
            menuMaxWidth={240}
            onClick={goBack}
          />
          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="forward" />}
            label={t('explorer.tbForward')}
            disabled={!canGoForward}
            menuItems={forwardMenuItems}
            menuMaxWidth={240}
            onClick={goForward}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="up" />}
            label={t('explorer.tbUp')}
            title={t('menu.upOneLevel')}
            disabled={selectedTreeId === 'desktop'}
            onClick={goUp}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="cut" />}
            label={t('explorer.tbCut')}
            title={t('menu.cut')}
            disabled={selectedFsNodes.length === 0 || selectedTreeId === FS_FOLDER_ID.TRASH}
            onClick={handleCut}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="copy" />}
            label={t('explorer.tbCopy')}
            title={t('menu.copy')}
            disabled={selectedFsNodes.length === 0 || selectedTreeId === FS_FOLDER_ID.TRASH}
            onClick={handleCopy}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="paste" />}
            label={t('explorer.tbPaste')}
            title={t('menu.paste')}
            disabled={!canPaste}
            onClick={handlePaste}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="undo" />}
            label={t('explorer.tbUndo')}
            disabled={!canUndo}
            onClick={() => {
              if (undo()) setSelectedKeys(new Set())
            }}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="delete" />}
            label={t('explorer.tbDelete')}
            title={t('ctx.delete')}
            disabled={selectedFsNodes.length === 0}
            onClick={handleDelete}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="properties" />}
            label={t('explorer.tbProperties')}
            onClick={openProperties}
          />

          <Win95RebarSeparator />

          <Win95RebarSplitButton
            icon={<Win95ExplorerToolSprite name="views" />}
            label={t('explorer.tbViews')}
            menuItems={viewsMenuItems}
            showCheckColumn
            menuMinWidth={118}
            onClick={cycleViewMode}
          />
        </Win95RebarToolbarRow>
      ) : null}

      {/* Row 3: Shared IE 4.01 Address Bar Band */}
      {showAddressBar ? (
        <Win95RebarAddressBand
          label={t('explorer.address')}
          iconSrc={currentAddressIcon}
          text={currentAddressText}
          locations={toolbarLocations.map<RebarAddressLocation>((loc) => ({
            key: loc.value,
            label: loc.label,
            iconSrc: loc.iconSrc,
            active: loc.value === selectedTreeId,
            onSelect: () => navigateToTree(loc.value),
          }))}
        />
      ) : null}
      </Win95Rebar>

      <div ref={splitRef} className="w95-exp-split">
        {/* Left Tree Pane */}
        {showAllFolders ? (
          <>
            <div className="w95-exp-pane w95-exp-pane--left" style={{ width: treeWidth }}>
              <div className="w95-exp-pane__header w95-tray">
                <span>{t('explorer.allFolders')}</span>
                <button
                  type="button"
                  className="w95-exp-pane__close"
                  aria-label={t('common.close')}
                  onClick={() => setShowAllFolders(false)}
                >
                  ×
                </button>
              </div>
              <div className="w95-exp-frame w95-bevel-in">
                <div className="w95-exp-tree" role="tree" aria-label={t('explorer.allFolders')}>
                {treeRows.map((row) => {
                  const isSelected = row.id === selectedTreeId
                  return (
                    <div
                      key={row.rowKey}
                      role="treeitem"
                      aria-selected={isSelected}
                      aria-expanded={row.hasChildren ? row.expanded : undefined}
                      className={`w95-tree-row${isSelected ? ' w95-tree-row--selected' : ''}`}
                      data-desktop-drop={
                        row.isTrash ? 'recycle' : row.realFolderId ? 'folder' : undefined
                      }
                      data-fs-id={row.realFolderId}
                      onClick={() => navigateToTree(row.id)}
                      onDoubleClick={() => {
                        if (row.hasChildren) toggleExpand(row.rowKey)
                      }}
                    >
                      {row.depth > 0
                        ? row.ancestorHasNext.slice(1).map((hasLine, idx) => (
                            <span
                              key={idx}
                              className={`w95-tree-row__indent${hasLine ? ' w95-tree-row__indent--line' : ''}`}
                              aria-hidden="true"
                            />
                          ))
                        : null}

                      {row.depth > 0 ? (
                        <span
                          className={`w95-tree-row__joint${row.isLast ? ' w95-tree-row__joint--last' : ''}`}
                          aria-hidden="true"
                        >
                          {row.hasChildren ? (
                            <button
                              type="button"
                              className="w95-tree-row__toggle"
                              aria-label={row.expanded ? 'Collapse' : 'Expand'}
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleExpand(row.rowKey)
                              }}
                              onDoubleClick={(e) => e.stopPropagation()}
                            >
                              <TreeToggleGlyph expanded={row.expanded} />
                            </button>
                          ) : null}
                        </span>
                      ) : null}

                      <img
                        className="w95-tree-row__icon"
                        src={row.iconSrc}
                        alt=""
                        width={16}
                        height={16}
                        draggable={false}
                      />
                      <span className="w95-tree-row__label">{row.label}</span>
                    </div>
                  )
                })}
                </div>
              </div>
            </div>

            {/* Draggable Center Splitter */}
            <div
              className="w95-exp-splitter"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize folder tree"
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.preventDefault()
                splitterDragRef.current = { startX: e.clientX, originWidth: treeWidth }
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                const drag = splitterDragRef.current
                if (!drag) return
                const totalW = splitRef.current?.clientWidth ?? 540
                const maxLeft = Math.max(150, Math.min(360, totalW - 180))
                const next = Math.round(
                  Math.max(120, Math.min(maxLeft, drag.originWidth + (e.clientX - drag.startX))),
                )
                setTreeWidth(next)
              }}
              onPointerUp={(e) => {
                splitterDragRef.current = null
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId)
                }
              }}
              onPointerCancel={(e) => {
                splitterDragRef.current = null
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId)
                }
              }}
            />
          </>
        ) : null}

        {/* Right File List Pane */}
        <div className="w95-exp-pane w95-exp-pane--right">
          <div className="w95-exp-frame w95-bevel-in">
            <div
              ref={rightViewRef}
              className={`w95-explorer-view w95-exp-right-view${
                viewMode === 'details' ? ' w95-explorer-view--details' : ''
              }`}
            data-desktop-drop={
              selectedTreeId === FS_FOLDER_ID.TRASH
                ? 'recycle'
                : activeRealFolderId
                  ? 'folder'
                  : undefined
            }
            data-fs-id={activeRealFolderId ?? undefined}
            onPointerDown={handleRightViewPointerDown}
            onPointerMove={handleRightViewPointerMove}
            onPointerUp={handleRightViewPointerUp}
            onPointerCancel={handleRightViewPointerUp}
            onContextMenu={(e) => handleRightContextMenu(e, null)}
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
                  <span className="w95-bevel-out">{t('explorer.colModified')}</span>
                </div>
                <div className="w95-exp-details-body">
                  {rightEntries.map((entry) => {
                    const selected = selectedKeys.has(entry.key)
                    const cut = entry.kind === 'fs' && isNodeCut(clipboard, entry.node.id)
                    return (
                      <button
                        key={entry.key}
                        type="button"
                        data-exp-item-key={entry.key}
                        data-desktop-drop={
                          entry.kind === 'fs' && entry.node.kind === 'folder'
                            ? 'folder'
                            : entry.kind === 'virtual' && entry.targetTreeId === FS_FOLDER_ID.TRASH
                              ? 'recycle'
                              : undefined
                        }
                        data-fs-id={
                          entry.kind === 'fs' && entry.node.kind === 'folder'
                            ? entry.node.id
                            : undefined
                        }
                        className={`w95-exp-details-row${selected ? ' w95-details-row--selected' : ''}${cut ? ' w95-item--cut' : ''}`}
                        onPointerDown={(e) => handleItemPointerDown(entry, e)}
                        onPointerMove={handleItemPointerMove}
                        onPointerUp={handleItemPointerUp}
                        onPointerCancel={handleItemPointerUp}
                        onDoubleClick={() => openEntry(entry)}
                        onContextMenu={(e) =>
                          handleRightContextMenu(e, entry.kind === 'fs' ? entry.node.id : null)
                        }
                      >
                        <span className="w95-details-row__name">
                          <img src={entry.iconSrc} alt="" width={16} height={16} draggable={false} />
                          <span className="w95-details-row__desc">
                            {entry.kind === 'fs' ? entry.node.name : entry.label}
                          </span>
                        </span>
                        <span className="w95-exp-details-num">
                          {entry.kind === 'fs' && entry.node.kind !== 'folder'
                            ? formatFsSize(entry.node.size, locale)
                            : ''}
                        </span>
                        <span className="w95-details-row__desc">{entry.typeLabel}</span>
                        <span className="w95-details-row__desc">
                          {entry.kind === 'fs' ? formatFsModified(entry.node.updatedAt, locale) : ''}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : viewMode === 'small' ? (
              <div className="w95-icon-list-small">
                {rightEntries.map((entry) => {
                  const selected = selectedKeys.has(entry.key)
                  const cut = entry.kind === 'fs' && isNodeCut(clipboard, entry.node.id)
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      data-exp-item-key={entry.key}
                      data-desktop-drop={
                        entry.kind === 'fs' && entry.node.kind === 'folder' ? 'folder' : undefined
                      }
                      data-fs-id={
                        entry.kind === 'fs' && entry.node.kind === 'folder'
                          ? entry.node.id
                          : undefined
                      }
                      className={`w95-small-icon${selected ? ' w95-small-icon--selected' : ''}${cut ? ' w95-item--cut' : ''}`}
                      onPointerDown={(e) => handleItemPointerDown(entry, e)}
                      onPointerMove={handleItemPointerMove}
                      onPointerUp={handleItemPointerUp}
                      onPointerCancel={handleItemPointerUp}
                      onDoubleClick={() => openEntry(entry)}
                      onContextMenu={(e) =>
                        handleRightContextMenu(e, entry.kind === 'fs' ? entry.node.id : null)
                      }
                    >
                      <img src={entry.iconSrc} alt="" width={16} height={16} draggable={false} />
                      <span>{entry.kind === 'fs' ? entry.node.name : entry.label}</span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div
                ref={rightCanvasRef}
                className="w95-folder-canvas"
                style={canvasSize(resolvedPositions)}
              >
                {rightEntries.map((entry, index) => {
                  const selected = selectedKeys.has(entry.key)
                  const focused = focusedKey === entry.key
                  const cut = entry.kind === 'fs' && isNodeCut(clipboard, entry.node.id)
                  const point = resolvedPositions[entry.key] ?? gridPoint(index, rightViewWidth || 280)
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      data-exp-item-key={entry.key}
                      data-desktop-drop={
                        entry.kind === 'fs' && entry.node.kind === 'folder'
                          ? 'folder'
                          : entry.kind === 'virtual' && entry.targetTreeId === FS_FOLDER_ID.TRASH
                            ? 'recycle'
                            : undefined
                      }
                      data-fs-id={
                        entry.kind === 'fs' && entry.node.kind === 'folder'
                          ? entry.node.id
                          : undefined
                      }
                      className={`w95-grid-icon w95-grid-icon--free${selected ? ' w95-grid-icon--selected' : ''}${focused ? ' w95-grid-icon--focused' : ''}${cut ? ' w95-item--cut' : ''}`}
                      style={{ left: point.x, top: point.y }}
                      onPointerDown={(e) => handleItemPointerDown(entry, e)}
                      onPointerMove={handleItemPointerMove}
                      onPointerUp={handleItemPointerUp}
                      onPointerCancel={handleItemPointerUp}
                      onDoubleClick={() => openEntry(entry)}
                      onContextMenu={(e) =>
                        handleRightContextMenu(e, entry.kind === 'fs' ? entry.node.id : null)
                      }
                    >
                      <span
                        className="w95-icon-glyph"
                        style={{ '--w95-icon-mask': `url("${entry.iconSrc}")` } as CSSProperties}
                      >
                        <img src={entry.iconSrc} alt="" width={32} height={32} draggable={false} />
                        {entry.kind === 'fs' && entry.node.kind === 'shortcut' ? (
                          <Win95ShortcutBadge />
                        ) : null}
                      </span>
                      <Win95IconLabel
                        text={entry.kind === 'fs' ? entry.node.name : entry.label}
                        className="w95-grid-icon__label"
                      />
                    </button>
                  )
                })}
              </div>
            )}

            {marquee ? (
              <div
                className="w95-explorer-marquee"
                style={{
                  left: marquee.x,
                  top: marquee.y,
                  width: marquee.width,
                  height: marquee.height,
                }}
                aria-hidden="true"
              />
            ) : null}
            </div>
          </div>
        </div>
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {selectedKeys.size > 0
              ? t('explorer.statusSelected', { count: selectedKeys.size })
              : t('status.objects', { count: rightEntries.length })}
          </div>
          <div className="w95-statusbar__pane w95-statusbar__pane--size w95-tray">
            {formatFsSize(totalBytes, locale)}
          </div>
          <Win95ShellStatusZone label={t('app.computer.title')} />
        </div>
      ) : null}

      {contextMenu
        ? createPortal(
            <ul
              className="w95-ctx w95-window-frame"
              style={{
                left: Math.min(contextMenu.x, window.innerWidth - 170),
                top: Math.min(contextMenu.y, window.innerHeight - 210),
                zIndex: 1300,
              }}
              role="menu"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
            >
              {contextMenu.targetNodeId ? (
                selectedTreeId === FS_FOLDER_ID.TRASH ? (
                  <>
                    <li className="w95-ctx__entry">
                      <button
                        type="button"
                        className="w95-ctx__item w95-ctx__item--default"
                        onClick={() => {
                          restoreFromTrash(contextMenu.targetNodeId!)
                          setContextMenu(null)
                        }}
                      >
                        <span className="w95-ctx__check" />
                        <span className="w95-ctx__label">{t('sysmenu.restore')}</span>
                      </button>
                    </li>
                    <li className="w95-ctx__divider" aria-hidden="true" />
                    <li className="w95-ctx__entry">
                      <button
                        type="button"
                        className="w95-ctx__item"
                        onClick={() => {
                          emptyTrash()
                          setContextMenu(null)
                        }}
                      >
                        <span className="w95-ctx__check" />
                        <span className="w95-ctx__label">{t('menu.emptyRecycle')}</span>
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="w95-ctx__entry">
                      <button
                        type="button"
                        className="w95-ctx__item w95-ctx__item--default"
                        onClick={() => {
                          const target = rightEntries.find((e) => e.key === contextMenu.targetNodeId)
                          setContextMenu(null)
                          if (target) openEntry(target)
                        }}
                      >
                        <span className="w95-ctx__check" />
                        <span className="w95-ctx__label">{t('ctx.open')}</span>
                      </button>
                    </li>
                    <li className="w95-ctx__divider" aria-hidden="true" />
                    <li className="w95-ctx__entry">
                      <button
                        type="button"
                        className="w95-ctx__item"
                        onClick={() => {
                          setContextMenu(null)
                          handleCut()
                        }}
                      >
                        <span className="w95-ctx__check" />
                        <span className="w95-ctx__label">{t('ctx.cut')}</span>
                      </button>
                    </li>
                    <li className="w95-ctx__entry">
                      <button
                        type="button"
                        className="w95-ctx__item"
                        onClick={() => {
                          setContextMenu(null)
                          handleCopy()
                        }}
                      >
                        <span className="w95-ctx__check" />
                        <span className="w95-ctx__label">{t('ctx.copy')}</span>
                      </button>
                    </li>
                    <li className="w95-ctx__divider" aria-hidden="true" />
                    <li className="w95-ctx__entry">
                      <button
                        type="button"
                        className="w95-ctx__item"
                        onClick={() => {
                          setContextMenu(null)
                          handleDelete()
                        }}
                      >
                        <span className="w95-ctx__check" />
                        <span className="w95-ctx__label">{t('ctx.delete')}</span>
                      </button>
                    </li>
                    <li className="w95-ctx__entry">
                      <button
                        type="button"
                        className="w95-ctx__item"
                        disabled={selectedFsNodes.length !== 1}
                        onClick={() => {
                          setContextMenu(null)
                          handleRename()
                        }}
                      >
                        <span className="w95-ctx__check" />
                        <span className="w95-ctx__label">{t('ctx.rename')}</span>
                      </button>
                    </li>
                  </>
                )
              ) : (
                <>
                  <li className="w95-ctx__entry">
                    <button
                      type="button"
                      className="w95-ctx__item"
                      disabled={!canPaste}
                      onClick={() => {
                        setContextMenu(null)
                        handlePaste()
                      }}
                    >
                      <span className="w95-ctx__check" />
                      <span className="w95-ctx__label">{t('ctx.paste')}</span>
                    </button>
                  </li>
                  <li className="w95-ctx__divider" aria-hidden="true" />
                  <li className="w95-ctx__entry">
                    <button
                      type="button"
                      className="w95-ctx__item"
                      disabled={!activeRealFolderId}
                      onClick={() => {
                        setContextMenu(null)
                        handleNewFolder()
                      }}
                    >
                      <span className="w95-ctx__check" />
                      <span className="w95-ctx__label">{t('ctx.newFolder')}</span>
                    </button>
                  </li>
                  <li className="w95-ctx__entry">
                    <button
                      type="button"
                      className="w95-ctx__item"
                      disabled={!activeRealFolderId}
                      onClick={() => {
                        setContextMenu(null)
                        handleNewTextDoc()
                      }}
                    >
                      <span className="w95-ctx__check" />
                      <span className="w95-ctx__label">{t('ctx.newTextDoc')}</span>
                    </button>
                  </li>
                </>
              )}
            </ul>,
            document.body,
          )
        : null}

      {dragGhosts.length > 0
        ? createPortal(
            <>
              {dragGhosts.map((ghost) => (
                <div
                  key={ghost.key}
                  className="w95-drag-ghost"
                  style={{ left: ghost.x, top: ghost.y }}
                >
                  <img src={ghost.iconSrc} alt="" draggable={false} />
                  <span>{ghost.name}</span>
                </div>
              ))}
            </>,
            document.body,
          )
        : null}

      {moveErrorName
        ? createPortal(
            <FsMoveErrorAlert name={moveErrorName} onClose={() => setMoveErrorName(null)} />,
            document.body,
          )
        : null}

      {pendingShortcut ? (
        <Win95ShortcutDialog
          onConfirm={() => {
            for (const entry of pendingShortcut.entries) {
              createFile({
                parentId: pendingShortcut.targetFolderId,
                name: formatShortcutName(entry.label, locale),
                kind: 'shortcut',
                content: encodeShortcutContent(shortcutPayloadForVirtual(entry)),
              })
            }
            setPendingShortcut(null)
          }}
          onCancel={() => setPendingShortcut(null)}
        />
      ) : null}

      {renameTargetId
        ? (() => {
            const target = readNode(renameTargetId)
            if (!target) return null
            return (
              <Win95RenameDialog
                initialName={target.name}
                isFolder={target.kind === 'folder'}
                iconSrc={iconSrcForFsNode(target)}
                onSubmit={(nextName) => {
                  renameNode(target.id, nextName)
                  setRenameTargetId(null)
                }}
                onCancel={() => setRenameTargetId(null)}
              />
            )
          })()
        : null}
    </div>
  )
}
