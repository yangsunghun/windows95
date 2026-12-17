import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { FsMoveErrorAlert } from '../../components/fs-move-error-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95IconLabel } from '../../components/win95-icon-label'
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
import { Win95RenameDialog } from '../../components/win95-rename-dialog'
import { Win95ShortcutBadge, Win95ShortcutDialog } from '../../components/win95-shortcut-dialog'
import { FS_FOLDER_ID } from '../../fs'
import { formatFsModified, formatFsSize, fsNodeTypeKey } from '../../fs/fs-format'
import { formatPathLabel } from '../../fs/fs-path'
import {
  encodeShortcutContent,
  formatShortcutName,
  iconSrcForFsNode,
} from '../../fs/fs-launch'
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
import { useFs } from '../../fs/use-fs'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import { pulseBusy, scheduleWithBusy } from '../../lib/busy-cursor'
import { playSound } from '../../lib/sound-engine'
import { findSpatialNeighbor, isNavDirection, type SpatialItem } from '../../lib/spatial-nav'
import type { FsNode } from '../../fs/types'
import type { AppWindowProps } from '../types'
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
} from './icon-layout'

type ViewMode = 'large' | 'small' | 'details'

const ROOT_LAYOUT_KEY = '__my_computer__'

type ComputerRootItem = {
  id: string
  labelKey: TranslationKey
  typeKey: TranslationKey
  iconSrc: string
  targetAppId?: string
  folderId?: string
}

const ROOT_ITEMS: ComputerRootItem[] = [
  {
    id: 'floppy',
    labelKey: 'computer.floppy',
    typeKey: 'explorer.type.floppy',
    iconSrc: '/icons/diskette.png',
  },
  {
    id: 'drive-c',
    labelKey: 'computer.driveC',
    typeKey: 'explorer.type.localDisk',
    iconSrc: '/icons/disk.png',
    folderId: FS_FOLDER_ID.C_DRIVE,
  },
  {
    id: 'control-panel',
    labelKey: 'computer.controlPanel',
    typeKey: 'explorer.type.systemFolder',
    iconSrc: '/icons/control-panel.png',
    targetAppId: 'control-panel',
  },
  {
    id: 'printers',
    labelKey: 'computer.printers',
    typeKey: 'explorer.type.systemFolder',
    iconSrc: '/icons/folder-printers.png',
    targetAppId: 'printers',
  },
]

export function ComputerApp({
  close,
  openApp,
  openFsNode,
  launchParams,
  setTitle,
}: AppWindowProps) {
  const { locale, t } = useI18n()
  const {
    listChildren,
    nodes,
    canUndo,
    readNode,
    createFile,
    moveNode,
    copyNode,
    moveToTrash,
    renameNode,
    undo,
  } = useFs()
  const clipboard = useFsClipboard()
  const [folderId, setFolderId] = useState<string | null>(() => launchParams?.folderId ?? null)
  const [navHistory, setNavHistory] = useState<{ stack: (string | null)[]; index: number }>(() => ({
    stack: [launchParams?.folderId ?? null],
    index: 0,
  }))
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set())
  const [focusedKey, setFocusedKey] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showToolbar, setShowToolbar] = useState(true)
  const [showAddressBar, setShowAddressBar] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [iconLayout, setIconLayout] = useState(loadIconLayout)
  const [viewWidth, setViewWidth] = useState(0)
  const shellRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const marqueeOriginRef = useRef<{ x: number; y: number } | null>(null)
  const [viewMarquee, setViewMarquee] = useState<{
    x: number
    y: number
    width: number
    height: number
  } | null>(null)
  const explorerDragRef = useRef<{
    kind: 'root' | 'fs'
    nodeId: string
    nodeIds: string[]
    startX: number
    startY: number
    offsetX: number
    offsetY: number
    ghostOffsets: Record<string, { x: number; y: number }>
    moved: boolean
  } | null>(null)
  const [dragGhosts, setDragGhosts] = useState<
    { key: string; iconSrc: string; name: string; x: number; y: number }[]
  >([])
  const [moveErrorName, setMoveErrorName] = useState<string | null>(null)
  const [renameNodeId, setRenameNodeId] = useState<string | null>(null)
  const [floppyErrorOpen, setFloppyErrorOpen] = useState(false)
  const [pendingShortcut, setPendingShortcut] = useState<{
    targetFolderId: string
    items: ComputerRootItem[]
  } | null>(null)
  const fsEntries = useMemo(() => (folderId ? listChildren(folderId) : []), [folderId, listChildren])
  const layoutKey = folderId ?? ROOT_LAYOUT_KEY
  const activeIds = useMemo(
    () => (folderId ? fsEntries.map((entry) => entry.id) : ROOT_ITEMS.map((item) => item.id)),
    [folderId, fsEntries],
  )
  const autoArrange = iconLayout[layoutKey]?.autoArrange ?? false

  const resolvedPositions = useMemo<Record<string, IconPoint>>(() => {
    if (viewMode !== 'large') return {}
    const width = viewWidth || 280
    const slot = iconLayout[layoutKey] ?? { autoArrange: false, positions: {} }
    const idSet = new Set(activeIds)
    const kept: Record<string, IconPoint> = {}
    for (const [id, point] of Object.entries(slot.positions)) {
      if (idSet.has(id)) kept[id] = point
    }
    if (slot.autoArrange) {
      return gridPositions(orderByPosition(activeIds, kept), width)
    }
    const positions: Record<string, IconPoint> = { ...kept }
    const used = Object.values(positions)
    for (const id of activeIds) {
      if (!positions[id]) {
        const point = nextFreePoint(used, width)
        positions[id] = point
        used.push(point)
      }
    }
    return positions
  }, [activeIds, iconLayout, layoutKey, viewMode, viewWidth])

  const clearSelectedKeys = useCallback(() => {
    setSelectedKeys((prev) => (prev.size === 0 ? prev : new Set()))
  }, [])

  const selectSingleKey = useCallback((key: string, additive = false) => {
    setSelectedKeys((prev) => {
      if (!additive) return new Set([key])
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const clearDesktopDropHover = () => {
    clearFsDropHighlight()
    document.querySelectorAll('.w95-desktop-icon--drop-target').forEach((el) => {
      el.classList.remove('w95-desktop-icon--drop-target')
    })
  }

  const paintDesktopDropHover = (clientX: number, clientY: number, dragId: string) => {
    const drop = readFsPointerDrop(clientX, clientY, dragId)
    paintFsDropHighlight(clientX, clientY, drop)
    document.querySelectorAll('.w95-desktop-icon--drop-target').forEach((el) => {
      el.classList.remove('w95-desktop-icon--drop-target')
    })
    if (drop.kind !== 'folder' && drop.kind !== 'recycle') return
    const hit = document.elementFromPoint(clientX, clientY)
    const icon = hit?.closest<HTMLElement>('.w95-desktop-icon[data-desktop-drop]')
    if (!icon) return
    if (drop.kind === 'recycle' && icon.dataset.desktopDrop === 'recycle') {
      icon.classList.add('w95-desktop-icon--drop-target')
    }
    if (drop.kind === 'folder' && icon.dataset.fsId === drop.id) {
      icon.classList.add('w95-desktop-icon--drop-target')
    }
  }

  const placeInsideView = (
    clientX: number,
    clientY: number,
    drag: {
      nodeId: string
      nodeIds: string[]
      startX: number
      startY: number
      offsetX: number
      offsetY: number
    },
  ): boolean => {
    if (viewMode !== 'large') return false
    const view = viewRef.current
    const canvas = canvasRef.current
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
    const width = viewWidth || view.clientWidth
    setIconLayout((prev) => {
      const current = prev[layoutKey] ?? { autoArrange: false, positions: {} }
      let positions: Record<string, IconPoint>
      if (current.autoArrange) {
        positions = gridPositions(
          reorderToCell(
            activeIds,
            current.positions,
            drag.nodeId,
            point,
            width,
          ),
          width,
        )
      } else if (drag.nodeIds.length > 1) {
        positions = { ...current.positions }
        for (const id of drag.nodeIds) {
          const orig = current.positions[id] ?? resolvedPositions[id] ?? { x: 0, y: 0 }
          positions[id] = {
            x: Math.min(2000, Math.max(0, Math.round(orig.x + dx))),
            y: Math.min(2000, Math.max(0, Math.round(orig.y + dy))),
          }
        }
      } else {
        positions = { ...current.positions, [drag.nodeId]: point }
      }
      const next = { ...prev, [layoutKey]: { ...current, positions } }
      saveIconLayout(next)
      return next
    })
    return true
  }

  const finishExplorerDrag = (clientX: number, clientY: number, additive: boolean) => {
    const drag = explorerDragRef.current
    explorerDragRef.current = null
    clearDesktopDropHover()
    setDragGhosts([])
    if (!drag?.moved) {
      if (drag && !additive) {
        selectSingleKey(drag.nodeId, false)
      }
      return
    }

    if (drag.kind === 'root') {
      const placed = placeInsideView(clientX, clientY, drag)
      if (!placed) {
        const targetFolderId = readShortcutDropFolder(clientX, clientY)
        if (targetFolderId) {
          const items = drag.nodeIds
            .map((id) => ROOT_ITEMS.find((entry) => entry.id === id))
            .filter((entry): entry is ComputerRootItem => Boolean(entry))
          if (items.length > 0) {
            setPendingShortcut({ targetFolderId, items })
          }
        }
      }
      return
    }

    const drop = readFsPointerDrop(clientX, clientY, drag.nodeId)
    const showSameFolderError = () => {
      const name = readNode(drag.nodeId)?.name
      if (name) setMoveErrorName(name)
    }
    if (drop.kind === 'self') {
      showSameFolderError()
      return
    }
    if (drop.kind === 'recycle') {
      for (const id of drag.nodeIds) moveToTrash(id)
      playSound('chimes')
      clearSelectedKeys()
      return
    }
    if (drop.kind === 'folder' && drop.id !== folderId) {
      let movedAny = false
      for (const id of drag.nodeIds) {
        const node = readNode(id)
        if (!node) continue
        if (drop.id === node.id || drop.id === node.parentId) {
          if (drag.nodeIds.length === 1) {
            showSameFolderError()
            return
          }
          continue
        }
        if (moveNode(id, drop.id)) movedAny = true
      }
      if (movedAny) clearSelectedKeys()
      return
    }

    const placed = placeInsideView(clientX, clientY, drag)
    if (placed) return

    if (drop.kind === 'folder' && drop.id === folderId) {
      showSameFolderError()
      return
    }
    if (drop.kind === 'blocked') return

    const hit = document.elementFromPoint(clientX, clientY)
    if (hit?.closest('.w95-workspace') && !hit.closest('.w95-window')) {
      let movedAny = false
      for (const id of drag.nodeIds) {
        if (moveNode(id, FS_FOLDER_ID.DESKTOP)) movedAny = true
      }
      if (movedAny) clearSelectedKeys()
    }
  }

  const handleRootPointerDown = (item: ComputerRootItem, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    event.stopPropagation()
    setFocusedKey(item.id)
    const additive = event.ctrlKey || event.metaKey
    if (additive) {
      selectSingleKey(item.id, true)
      return
    }
    const alreadySelected = selectedKeys.has(item.id)
    if (!alreadySelected) {
      selectSingleKey(item.id, false)
    }
    const dragIds = alreadySelected
      ? ROOT_ITEMS.filter((entry) => selectedKeys.has(entry.id)).map((entry) => entry.id)
      : [item.id]

    const rect = event.currentTarget.getBoundingClientRect()
    const ghostOffsets: Record<string, { x: number; y: number }> = {}
    const viewEl = viewRef.current
    if (viewEl) {
      for (const id of dragIds) {
        const btn = viewEl.querySelector<HTMLElement>(`.w95-grid-icon[data-item-key="${CSS.escape(id)}"]`)
        const r = btn?.getBoundingClientRect() ?? rect
        ghostOffsets[id] = { x: r.left - event.clientX, y: r.top - event.clientY }
      }
    } else {
      ghostOffsets[item.id] = { x: rect.left - event.clientX, y: rect.top - event.clientY }
    }

    explorerDragRef.current = {
      kind: 'root',
      nodeId: item.id,
      nodeIds: dragIds,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      ghostOffsets,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleRootPointerMove = (item: ComputerRootItem, event: PointerEvent<HTMLButtonElement>) => {
    const drag = explorerDragRef.current
    if (!drag || drag.kind !== 'root' || drag.nodeId !== item.id) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    setDragGhosts(
      drag.nodeIds.flatMap((id) => {
        const entry = ROOT_ITEMS.find((root) => root.id === id)
        if (!entry) return []
        const off = drag.ghostOffsets[id] ?? { x: -drag.offsetX, y: -drag.offsetY }
        return [
          {
            key: id,
            iconSrc: entry.iconSrc,
            name: t(entry.labelKey),
            x: event.clientX + off.x,
            y: event.clientY + off.y,
          },
        ]
      }),
    )
    const drop = readFsPointerDrop(event.clientX, event.clientY, '__shortcut_source__')
    if (drop.kind === 'folder') {
      paintDesktopDropHover(event.clientX, event.clientY, '__shortcut_source__')
    } else {
      clearDesktopDropHover()
    }
  }

  const handleRootPointerUp = (item: ComputerRootItem, event: PointerEvent<HTMLButtonElement>) => {
    if (explorerDragRef.current?.kind !== 'root' || explorerDragRef.current.nodeId !== item.id) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    finishExplorerDrag(event.clientX, event.clientY, event.ctrlKey || event.metaKey)
  }

  const handleFsPointerDown = (node: FsNode, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    event.stopPropagation()
    setFocusedKey(node.id)
    const additive = event.ctrlKey || event.metaKey
    if (additive) {
      selectSingleKey(node.id, true)
      return
    }
    const alreadySelected = selectedKeys.has(node.id)
    if (!alreadySelected) {
      selectSingleKey(node.id, false)
    }
    const dragIds = alreadySelected
      ? fsEntries.filter((e) => selectedKeys.has(e.id)).map((e) => e.id)
      : [node.id]

    const rect = event.currentTarget.getBoundingClientRect()
    const ghostOffsets: Record<string, { x: number; y: number }> = {}
    const viewEl = viewRef.current
    if (viewEl) {
      for (const id of dragIds) {
        const btn = viewEl.querySelector<HTMLElement>(`.w95-grid-icon[data-item-key="${CSS.escape(id)}"]`)
        const r = btn?.getBoundingClientRect() ?? rect
        ghostOffsets[id] = { x: r.left - event.clientX, y: r.top - event.clientY }
      }
    } else {
      ghostOffsets[node.id] = { x: rect.left - event.clientX, y: rect.top - event.clientY }
    }

    explorerDragRef.current = {
      kind: 'fs',
      nodeId: node.id,
      nodeIds: dragIds,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      ghostOffsets,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleFsPointerMove = (node: FsNode, event: PointerEvent<HTMLButtonElement>) => {
    const drag = explorerDragRef.current
    if (!drag || drag.kind !== 'fs' || drag.nodeId !== node.id) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    setDragGhosts(
      drag.nodeIds.flatMap((id) => {
        const entry = fsEntries.find((item) => item.id === id)
        if (!entry) return []
        const off = drag.ghostOffsets[id] ?? { x: -drag.offsetX, y: -drag.offsetY }
        return [
          {
            key: id,
            iconSrc: iconSrcForFsNode(entry),
            name: entry.name,
            x: event.clientX + off.x,
            y: event.clientY + off.y,
          },
        ]
      }),
    )
    paintDesktopDropHover(event.clientX, event.clientY, drag.nodeId)
    if (folderId) {
      const drop = readFsPointerDrop(event.clientX, event.clientY, drag.nodeId)
      if (drop.kind === 'folder' && drop.id === folderId) {
        shellRef.current?.classList.remove('w95-shell-app--drop-target')
        shellRef.current?.closest('.w95-window')?.classList.remove('w95-shell-app--drop-target')
      }
    }
  }

  const handleFsPointerUp = (node: FsNode, event: PointerEvent<HTMLButtonElement>) => {
    if (explorerDragRef.current?.kind !== 'fs' || explorerDragRef.current.nodeId !== node.id) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    finishExplorerDrag(event.clientX, event.clientY, event.ctrlKey || event.metaKey)
  }

  const handleViewPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-item-key]')) return
    const wasInactive = Boolean(shellRef.current?.closest('.w95-window--inactive'))
    shellRef.current?.focus()
    if (!wasInactive) {
      clearSelectedKeys()
    }
    const el = event.currentTarget
    const rect = el.getBoundingClientRect()
    marqueeOriginRef.current = {
      x: event.clientX - rect.left + el.scrollLeft,
      y: event.clientY - rect.top + el.scrollTop,
    }
    el.setPointerCapture(event.pointerId)
  }

  const handleViewPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const origin = marqueeOriginRef.current
    if (!origin) return
    const el = event.currentTarget
    const rect = el.getBoundingClientRect()
    const curX = Math.max(0, Math.min(el.scrollWidth, event.clientX - rect.left + el.scrollLeft))
    const curY = Math.max(0, Math.min(el.scrollHeight, event.clientY - rect.top + el.scrollTop))
    const x = Math.min(origin.x, curX)
    const y = Math.min(origin.y, curY)
    const width = Math.abs(curX - origin.x)
    const height = Math.abs(curY - origin.y)
    if (width < 3 && height < 3) return

    setViewMarquee({ x, y, width, height })

    const next = new Set<string>()
    const buttons = el.querySelectorAll<HTMLElement>('[data-item-key]')
    for (const btn of buttons) {
      const key = btn.dataset.itemKey
      if (!key) continue
      const br = btn.getBoundingClientRect()
      const bx = br.left - rect.left + el.scrollLeft
      const by = br.top - rect.top + el.scrollTop
      if (bx < x + width && bx + br.width > x && by < y + height && by + br.height > y) {
        next.add(key)
      }
    }
    setSelectedKeys(next)
  }

  const handleViewPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    marqueeOriginRef.current = null
    setViewMarquee(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  useEffect(() => {
    if (folderId) {
      setTitle(`${formatPathLabel(folderId, nodes)} - ${t('app.computer.title')}`)
    } else {
      setTitle(t('app.computer.title'))
    }
  }, [folderId, nodes, setTitle, t])

  useEffect(() => {
    const win = shellRef.current?.closest<HTMLElement>('.w95-window')
    if (!win) return
    if (folderId) win.setAttribute('data-drop-folder', folderId)
    else win.removeAttribute('data-drop-folder')
    return () => win.removeAttribute('data-drop-folder')
  }, [folderId])

  useLayoutEffect(() => {
    const el = viewRef.current
    if (!el) return
    const measure = () => setViewWidth(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [folderId, viewMode])

  useEffect(() => {
    if (viewMode !== 'large' || viewWidth <= 0) return
    const slot = iconLayout[layoutKey]
    if (slot && sameIconPositions(slot.positions, resolvedPositions)) return
    saveIconLayout({
      ...iconLayout,
      [layoutKey]: { autoArrange, positions: resolvedPositions },
    })
  }, [autoArrange, iconLayout, layoutKey, resolvedPositions, viewMode, viewWidth])

  const arrangeByName = useCallback(() => {
    if (viewMode !== 'large' || viewWidth <= 0) return
    setIconLayout((prev) => {
      const slot = prev[layoutKey] ?? { autoArrange: false, positions: {} }
      const next = { ...prev, [layoutKey]: { ...slot, positions: gridPositions(activeIds, viewWidth) } }
      saveIconLayout(next)
      return next
    })
  }, [activeIds, layoutKey, viewMode, viewWidth])

  const toggleAutoArrange = useCallback(() => {
    if (viewMode !== 'large' || viewWidth <= 0) return
    setIconLayout((prev) => {
      const slot = prev[layoutKey] ?? { autoArrange: false, positions: {} }
      const enabled = !slot.autoArrange
      const next = {
        ...prev,
        [layoutKey]: {
          autoArrange: enabled,
          positions: enabled
            ? gridPositions(orderByPosition(activeIds, slot.positions), viewWidth)
            : slot.positions,
        },
      }
      saveIconLayout(next)
      return next
    })
  }, [activeIds, layoutKey, viewMode, viewWidth])

  const lineUpIcons = useCallback(() => {
    if (viewMode !== 'large' || viewWidth <= 0 || autoArrange) return
    setIconLayout((prev) => {
      const slot = prev[layoutKey] ?? { autoArrange: false, positions: {} }
      const next = {
        ...prev,
        [layoutKey]: { autoArrange: false, positions: lineUpPositions(activeIds, slot.positions, viewWidth) },
      }
      saveIconLayout(next)
      return next
    })
  }, [activeIds, autoArrange, layoutKey, viewMode, viewWidth])

  const objectCount = folderId ? fsEntries.length : ROOT_ITEMS.length

  const navigateToFolder = useCallback(
    (target: string | null) => {
      setFolderId(target)
      clearSelectedKeys()
      setFocusedKey(null)
      setNavHistory((prev) => {
        if (prev.stack[prev.index] === target) return prev
        const nextStack = [...prev.stack.slice(0, prev.index + 1), target]
        return { stack: nextStack, index: nextStack.length - 1 }
      })
    },
    [clearSelectedKeys],
  )

  const canGoBack = navHistory.index > 0
  const canGoForward = navHistory.index < navHistory.stack.length - 1

  const jumpToHistoryIndex = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= navHistory.stack.length) return
      const target = navHistory.stack[nextIdx]
      setNavHistory((prev) => ({ ...prev, index: nextIdx }))
      setFolderId(target)
      clearSelectedKeys()
      setFocusedKey(null)
    },
    [clearSelectedKeys, navHistory.stack],
  )

  const goBack = useCallback(() => {
    if (!canGoBack) return
    jumpToHistoryIndex(navHistory.index - 1)
  }, [canGoBack, jumpToHistoryIndex, navHistory.index])

  const goForward = useCallback(() => {
    if (!canGoForward) return
    jumpToHistoryIndex(navHistory.index + 1)
  }, [canGoForward, jumpToHistoryIndex, navHistory.index])

  const labelForFolder = useCallback(
    (target: string | null): string => {
      if (target === null) return t('app.computer.title')
      if (target === FS_FOLDER_ID.C_DRIVE) return t('computer.driveC')
      return nodes[target]?.name ?? formatPathLabel(target, nodes)
    },
    [nodes, t],
  )

  const typeLabelForNode = useCallback(
    (node: FsNode): string => t(fsNodeTypeKey(node)),
    [t],
  )

  const backMenuItems = useMemo<RebarMenuItem[]>(
    () =>
      navHistory.stack
        .slice(0, navHistory.index)
        .map((id, idx) => ({
          key: `back-${idx}-${id ?? 'root'}`,
          label: labelForFolder(id),
          onSelect: () => jumpToHistoryIndex(idx),
        }))
        .reverse(),
    [jumpToHistoryIndex, labelForFolder, navHistory.index, navHistory.stack],
  )

  const forwardMenuItems = useMemo<RebarMenuItem[]>(
    () =>
      navHistory.stack.slice(navHistory.index + 1).map((id, offset) => {
        const idx = navHistory.index + 1 + offset
        return {
          key: `fwd-${idx}-${id ?? 'root'}`,
          label: labelForFolder(id),
          onSelect: () => jumpToHistoryIndex(idx),
        }
      }),
    [jumpToHistoryIndex, labelForFolder, navHistory.index, navHistory.stack],
  )

  const cycleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === 'large' ? 'small' : prev === 'small' ? 'details' : 'large'))
  }, [])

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

  const goUp = useCallback(() => {
    if (!folderId) return
    const folder = readNode(folderId)
    if (!folder?.parentId) {
      navigateToFolder(null)
      return
    }
    navigateToFolder(folder.parentId)
  }, [folderId, navigateToFolder, readNode])

  const openRootItem = useCallback(
    (item: ComputerRootItem) => {
      if (item.id === 'floppy') {
        scheduleWithBusy('wait', 360, () => {
          playSound('chord')
          setFloppyErrorOpen(true)
        })
        return
      }
      if (item.folderId) {
        const targetFolder = item.folderId
        scheduleWithBusy('wait', 280, () => {
          navigateToFolder(targetFolder)
        })
        return
      }
      if (item.targetAppId) openApp(item.targetAppId)
    },
    [navigateToFolder, openApp, setFloppyErrorOpen],
  )

  const openFsEntry = useCallback(
    (node: FsNode) => {
      if (node.kind === 'folder') {
        pulseBusy('appstarting', 150)
        navigateToFolder(node.id)
        return
      }
      openFsNode(node.id)
    },
    [navigateToFolder, openFsNode],
  )

  const selectedRoots = useMemo(
    () => (folderId === null ? ROOT_ITEMS.filter((item) => selectedKeys.has(item.id)) : []),
    [folderId, selectedKeys],
  )
  const selectedFsEntries = useMemo(
    () => (folderId ? fsEntries.filter((node) => selectedKeys.has(node.id)) : []),
    [folderId, fsEntries, selectedKeys],
  )
  const selectedRoot = selectedRoots[0] ?? null
  const selectedFs = selectedFsEntries[0] ?? null

  const deleteSelected = useCallback(() => {
    if (selectedFsEntries.length === 0) return
    for (const entry of selectedFsEntries) {
      moveToTrash(entry.id)
    }
    playSound('chimes')
    clearSelectedKeys()
  }, [clearSelectedKeys, moveToTrash, selectedFsEntries])

  const renameSelected = useCallback(() => {
    if (selectedFsEntries.length !== 1 || !selectedFs) return
    setRenameNodeId(selectedFs.id)
  }, [selectedFs, selectedFsEntries.length, setRenameNodeId])

  const selectAllItems = useCallback(() => {
    if (folderId) {
      setSelectedKeys(new Set(fsEntries.map((entry) => entry.id)))
    } else {
      setSelectedKeys(new Set(ROOT_ITEMS.map((item) => item.id)))
    }
  }, [folderId, fsEntries])

  const cutSelected = useCallback(() => {
    if (!folderId || selectedFsEntries.length === 0) return
    setFsClipboard(
      'cut',
      selectedFsEntries.map((entry) => entry.id),
    )
  }, [folderId, selectedFsEntries])

  const copySelected = useCallback(() => {
    if (!folderId || selectedFsEntries.length === 0) return
    setFsClipboard(
      'copy',
      selectedFsEntries.map((entry) => entry.id),
    )
  }, [folderId, selectedFsEntries])

  const canPaste = Boolean(folderId && clipboard && clipboard.nodeIds.length > 0)

  const pasteIntoCurrent = useCallback(() => {
    if (!folderId || !clipboard || clipboard.nodeIds.length === 0) return
    if (clipboard.mode === 'cut') {
      let movedAny = false
      for (const id of clipboard.nodeIds) {
        const node = readNode(id)
        if (!node || node.parentId === folderId) continue
        if (moveNode(id, folderId)) movedAny = true
      }
      clearFsClipboard()
      if (movedAny) clearSelectedKeys()
      return
    }
    const createdIds: string[] = []
    for (const id of clipboard.nodeIds) {
      const created = copyNode(id, folderId, locale)
      if (created) createdIds.push(created.id)
    }
    if (createdIds.length > 0) {
      setSelectedKeys(new Set(createdIds))
      setFocusedKey(createdIds[0])
    }
  }, [clearSelectedKeys, clipboard, copyNode, folderId, locale, moveNode, readNode])

  const handleShellKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const mod = event.ctrlKey || event.metaKey
      if (mod && !event.altKey) {
        const key = event.key.toLowerCase()
        if (key === 'a') {
          event.preventDefault()
          selectAllItems()
          return
        }
        if (key === 'x') {
          event.preventDefault()
          cutSelected()
          return
        }
        if (key === 'c') {
          event.preventDefault()
          copySelected()
          return
        }
        if (key === 'v') {
          event.preventDefault()
          pasteIntoCurrent()
          return
        }
        if (key === 'z' && canUndo) {
          event.preventDefault()
          if (undo()) clearSelectedKeys()
          return
        }
      }
      if (!event.altKey && !event.metaKey && isNavDirection(event.key)) {
        const el = viewRef.current
        if (!el) return
        event.preventDefault()
        const viewRect = el.getBoundingClientRect()
        const buttons = Array.from(el.querySelectorAll<HTMLElement>('[data-item-key]'))
        const items: SpatialItem<string>[] = []
        for (const btn of buttons) {
          const key = btn.dataset.itemKey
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
          if (!event.ctrlKey) {
            selectSingleKey(nextKey, false)
          }
          const targetBtn = el.querySelector<HTMLElement>(
            `[data-item-key="${CSS.escape(nextKey)}"]`,
          )
          targetBtn?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }
        return
      }
      if (!event.altKey && !event.metaKey && event.key === ' ' && focusedKey) {
        event.preventDefault()
        selectSingleKey(focusedKey, event.ctrlKey)
        return
      }
      if (event.ctrlKey || event.altKey || event.metaKey) return
      if (event.key === 'Backspace' && folderId) {
        event.preventDefault()
        goUp()
        return
      }
      if (event.key === 'Delete' && selectedFsEntries.length > 0) {
        event.preventDefault()
        deleteSelected()
        return
      }
      if (event.key === 'F2' && selectedFsEntries.length === 1) {
        event.preventDefault()
        renameSelected()
        return
      }
      if (event.key === 'Enter') {
        if (folderId && selectedFsEntries.length > 0) {
          event.preventDefault()
          for (const entry of selectedFsEntries) openFsEntry(entry)
        } else if (!folderId && selectedRoots.length > 0) {
          event.preventDefault()
          for (const item of selectedRoots) openRootItem(item)
        } else if (focusedKey) {
          event.preventDefault()
          if (folderId) {
            const entry = fsEntries.find((n) => n.id === focusedKey)
            if (entry) openFsEntry(entry)
          } else {
            const item = ROOT_ITEMS.find((r) => r.id === focusedKey)
            if (item) openRootItem(item)
          }
        }
      }
    },
    [
      canUndo,
      clearSelectedKeys,
      copySelected,
      cutSelected,
      deleteSelected,
      focusedKey,
      folderId,
      fsEntries,
      goUp,
      openFsEntry,
      openRootItem,
      pasteIntoCurrent,
      renameSelected,
      selectAllItems,
      selectSingleKey,
      selectedFsEntries,
      selectedRoots,
      undo,
    ],
  )

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          {
            label: t('menu.open'),
            disabled: folderId ? selectedFsEntries.length === 0 : selectedRoots.length === 0,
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
          {
            label: t('explorer.tbUndo'),
            shortcut: 'Ctrl+Z',
            disabled: !canUndo,
            onSelect: () => {
              if (undo()) clearSelectedKeys()
            },
          },
          { type: 'divider' },
          {
            label: t('menu.cut'),
            shortcut: 'Ctrl+X',
            disabled: !folderId || selectedFsEntries.length === 0,
            onSelect: cutSelected,
          },
          {
            label: t('menu.copy'),
            shortcut: 'Ctrl+C',
            disabled: !folderId || selectedFsEntries.length === 0,
            onSelect: copySelected,
          },
          {
            label: t('menu.paste'),
            shortcut: 'Ctrl+V',
            disabled: !canPaste,
            onSelect: pasteIntoCurrent,
          },
          { type: 'divider' },
          {
            label: t('ctx.delete'),
            shortcut: 'Del',
            disabled: selectedFsEntries.length === 0,
            onSelect: deleteSelected,
          },
          {
            label: t('ctx.rename'),
            shortcut: 'F2',
            disabled: selectedFsEntries.length !== 1,
            onSelect: renameSelected,
          },
          { type: 'divider' },
          {
            label: t('menu.selectAll'),
            shortcut: 'Ctrl+A',
            onSelect: selectAllItems,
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
            label: t('menu.upOneLevel'),
            disabled: !folderId,
            onSelect: goUp,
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
            onSelect: clearSelectedKeys,
          },
        ],
      },
      {
        id: 'go',
        label: t('explorer.menuGo'),
        items: [
          { label: t('explorer.tbBack'), disabled: !canGoBack, onSelect: goBack },
          { label: t('explorer.tbForward'), disabled: !canGoForward, onSelect: goForward },
          { label: t('menu.upOneLevel'), disabled: !folderId, onSelect: goUp },
          { type: 'divider' },
          {
            label: t('app.computer.title'),
            onSelect: () => navigateToFolder(null),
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
            onSelect: () => navigateToFolder(FS_FOLDER_ID.MY_DOCUMENTS),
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
      arrangeByName,
      autoArrange,
      canGoBack,
      canGoForward,
      canPaste,
      canUndo,
      clearSelectedKeys,
      close,
      copySelected,
      cutSelected,
      folderId,
      goBack,
      goForward,
      lineUpIcons,
      navigateToFolder,
      nodes,
      openApp,
      pasteIntoCurrent,
      deleteSelected,
      goUp,
      openFsEntry,
      openRootItem,
      renameSelected,
      selectAllItems,
      selectedFs,
      selectedFsEntries.length,
      selectedRoot,
      selectedRoots.length,
      showAddressBar,
      showStatusBar,
      showToolbar,
      t,
      toggleAutoArrange,
      undo,
      viewMode,
    ],
  )

  const largeCanvasSize = viewMode === 'large' ? canvasSize(resolvedPositions) : null

  const renderFsIcon = (node: FsNode, style?: { left: number; top: number }) => (
    <button
      key={node.id}
      type="button"
      data-item-key={node.id}
      className={`w95-grid-icon${style ? ' w95-grid-icon--free' : ''}${selectedKeys.has(node.id) ? ' w95-grid-icon--selected' : ''}${focusedKey === node.id ? ' w95-grid-icon--focused' : ''}${isNodeCut(clipboard, node.id) ? ' w95-item--cut' : ''}`}
      style={style}
      data-desktop-drop={node.kind === 'folder' ? 'folder' : undefined}
      data-fs-id={node.kind === 'folder' ? node.id : undefined}
      onPointerDown={(e) => {
        shellRef.current?.focus()
        handleFsPointerDown(node, e)
      }}
      onPointerMove={(e) => handleFsPointerMove(node, e)}
      onPointerUp={(e) => handleFsPointerUp(node, e)}
      onPointerCancel={(e) => handleFsPointerUp(node, e)}
      onDoubleClick={() => openFsEntry(node)}
    >
      <span
        className="w95-icon-glyph"
        style={{ '--w95-icon-mask': `url("${iconSrcForFsNode(node)}")` } as CSSProperties}
      >
        <img src={iconSrcForFsNode(node)} alt="" width={32} height={32} draggable={false} />
        {node.kind === 'shortcut' ? <Win95ShortcutBadge /> : null}
      </span>
      <Win95IconLabel text={node.name} className="w95-grid-icon__label" />
    </button>
  )

  const renderFsLarge = () => {
    if (viewMode !== 'large' || !folderId) {
      return <div className="w95-icon-grid">{fsEntries.map((node) => renderFsIcon(node))}</div>
    }
    const size = canvasSize(resolvedPositions)
    return (
      <div ref={canvasRef} className="w95-folder-canvas" style={{ width: size.width, height: size.height }}>
        {fsEntries.map((node, index) => {
          const point = resolvedPositions[node.id] ?? gridPoint(index, viewWidth || 280)
          return renderFsIcon(node, { left: point.x, top: point.y })
        })}
      </div>
    )
  }

  const addressLocations = useMemo(
    () => [
      { value: null as string | null, label: t('app.computer.title'), iconSrc: '/icons/computer-small.png' },
      { value: FS_FOLDER_ID.C_DRIVE, label: 'C:\\', iconSrc: '/icons/disk.png' },
      {
        value: FS_FOLDER_ID.MY_DOCUMENTS,
        label: formatPathLabel(FS_FOLDER_ID.MY_DOCUMENTS, nodes),
        iconSrc: '/icons/folder.png',
      },
      {
        value: FS_FOLDER_ID.DESKTOP,
        label: formatPathLabel(FS_FOLDER_ID.DESKTOP, nodes),
        iconSrc: '/icons/folder.png',
      },
      {
        value: FS_FOLDER_ID.WINDOWS,
        label: formatPathLabel(FS_FOLDER_ID.WINDOWS, nodes),
        iconSrc: '/icons/folder.png',
      },
      ...(folderId &&
      ![
        FS_FOLDER_ID.C_DRIVE,
        FS_FOLDER_ID.MY_DOCUMENTS,
        FS_FOLDER_ID.DESKTOP,
        FS_FOLDER_ID.WINDOWS,
      ].includes(folderId as typeof FS_FOLDER_ID.C_DRIVE)
        ? [
            {
              value: folderId,
              label: formatPathLabel(folderId, nodes),
              iconSrc: '/icons/folder.png',
            },
          ]
        : []),
    ],
    [folderId, nodes, t],
  )

  const currentAddressIcon =
    folderId === null
      ? '/icons/computer-small.png'
      : folderId === FS_FOLDER_ID.C_DRIVE
        ? '/icons/disk.png'
        : '/icons/folder.png'
  const currentAddressText =
    folderId === null
      ? t('app.computer.title')
      : folderId === FS_FOLDER_ID.C_DRIVE
        ? 'C:\\'
        : formatPathLabel(folderId, nodes)

  return (
    <div
      ref={shellRef}
      className="w95-shell-app"
      tabIndex={-1}
      style={{ outline: 'none' }}
      onKeyDown={handleShellKeyDown}
    >
      <Win95Rebar>
        {/* Row 1: Shared IE 4.01 Menu Bar + Black 'e' Throbber */}
        <Win95RebarMenubarRow menus={menus} />

      {/* Row 2: Shared IE 4.01 Standard Buttons Toolbar */}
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
            disabled={!folderId}
            onClick={goUp}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="cut" />}
            label={t('explorer.tbCut')}
            title={t('menu.cut')}
            disabled={!folderId || selectedFsEntries.length === 0}
            onClick={cutSelected}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="copy" />}
            label={t('explorer.tbCopy')}
            title={t('menu.copy')}
            disabled={!folderId || selectedFsEntries.length === 0}
            onClick={copySelected}
          />
          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="paste" />}
            label={t('explorer.tbPaste')}
            title={t('menu.paste')}
            disabled={!canPaste}
            onClick={pasteIntoCurrent}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="undo" />}
            label={t('explorer.tbUndo')}
            disabled={!canUndo}
            onClick={() => {
              if (undo()) clearSelectedKeys()
            }}
          />

          <Win95RebarSeparator />

          <Win95RebarToolButton
            icon={<Win95ExplorerToolSprite name="delete" />}
            label={t('explorer.tbDelete')}
            title={t('ctx.delete')}
            disabled={selectedFsEntries.length === 0}
            onClick={deleteSelected}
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

      {/* Row 3: Shared IE 4.01 Address Bar Band */}
      {showAddressBar ? (
        <Win95RebarAddressBand
          label={t('explorer.address')}
          iconSrc={currentAddressIcon}
          text={currentAddressText}
          locations={addressLocations.map<RebarAddressLocation>((loc) => ({
            key: loc.value ?? 'root',
            label: loc.label,
            iconSrc: loc.iconSrc,
            active: loc.value === folderId,
            onSelect: () => navigateToFolder(loc.value),
          }))}
        />
      ) : null}
      </Win95Rebar>

      <div
        ref={viewRef}
        className={`w95-explorer-view w95-bevel-in${viewMode === 'details' ? ' w95-explorer-view--details' : ''}`}
        onPointerDown={handleViewPointerDown}
        onPointerMove={handleViewPointerMove}
        onPointerUp={handleViewPointerUp}
        onPointerCancel={handleViewPointerUp}
        role="presentation"
      >
        {folderId === null ? (
          viewMode === 'details' ? (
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
                {ROOT_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-item-key={item.id}
                    className={`w95-exp-details-row${selectedKeys.has(item.id) ? ' w95-details-row--selected' : ''}`}
                    onMouseDown={(e) => {
                      e.stopPropagation()
                      shellRef.current?.focus()
                      selectSingleKey(item.id, e.ctrlKey || e.metaKey)
                      setFocusedKey(item.id)
                    }}
                    onDoubleClick={() => openRootItem(item)}
                  >
                    <span className="w95-details-row__name">
                      <img src={item.iconSrc} alt="" width={16} height={16} draggable={false} />
                      <span className="w95-details-row__desc">{t(item.labelKey)}</span>
                    </span>
                    <span className="w95-exp-details-num" />
                    <span className="w95-details-row__desc">{t(item.typeKey)}</span>
                    <span className="w95-details-row__desc" />
                  </button>
                ))}
              </div>
            </div>
          ) : viewMode === 'small' ? (
            <div className="w95-icon-list-small">
              {ROOT_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-item-key={item.id}
                  className={`w95-small-icon${selectedKeys.has(item.id) ? ' w95-small-icon--selected' : ''}`}
                  onMouseDown={(e) => {
                    e.stopPropagation()
                    shellRef.current?.focus()
                    selectSingleKey(item.id, e.ctrlKey || e.metaKey)
                    setFocusedKey(item.id)
                  }}
                  onDoubleClick={() => openRootItem(item)}
                >
                  <img src={item.iconSrc} alt="" width={16} height={16} draggable={false} />
                  <span>{t(item.labelKey)}</span>
                </button>
              ))}
            </div>
          ) : (
            <div
              ref={canvasRef}
              className="w95-folder-canvas"
              style={{ width: largeCanvasSize?.width ?? 0, height: largeCanvasSize?.height ?? 0 }}
            >
              {ROOT_ITEMS.map((item, index) => {
                const point = resolvedPositions[item.id] ?? gridPoint(index, viewWidth || 280)
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-item-key={item.id}
                    className={`w95-grid-icon w95-grid-icon--free${selectedKeys.has(item.id) ? ' w95-grid-icon--selected' : ''}${focusedKey === item.id ? ' w95-grid-icon--focused' : ''}`}
                    style={{ left: point.x, top: point.y }}
                    onPointerDown={(e) => {
                      shellRef.current?.focus()
                      handleRootPointerDown(item, e)
                    }}
                    onPointerMove={(e) => handleRootPointerMove(item, e)}
                    onPointerUp={(e) => handleRootPointerUp(item, e)}
                    onPointerCancel={(e) => handleRootPointerUp(item, e)}
                    onDoubleClick={() => openRootItem(item)}
                  >
                    <span
                      className="w95-icon-glyph"
                      style={{ '--w95-icon-mask': `url("${item.iconSrc}")` } as CSSProperties}
                    >
                      <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} />
                    </span>
                    <Win95IconLabel text={t(item.labelKey)} className="w95-grid-icon__label" />
                  </button>
                )
              })}
            </div>
          )
        ) : viewMode === 'details' ? (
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
              {fsEntries.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  data-item-key={node.id}
                  data-desktop-drop={node.kind === 'folder' ? 'folder' : undefined}
                  data-fs-id={node.kind === 'folder' ? node.id : undefined}
                  className={`w95-exp-details-row${selectedKeys.has(node.id) ? ' w95-details-row--selected' : ''}${
                    isNodeCut(clipboard, node.id) ? ' w95-item--cut' : ''
                  }`}
                  onPointerDown={(e) => {
                    shellRef.current?.focus()
                    handleFsPointerDown(node, e)
                  }}
                  onPointerMove={(e) => handleFsPointerMove(node, e)}
                  onPointerUp={(e) => handleFsPointerUp(node, e)}
                  onPointerCancel={(e) => handleFsPointerUp(node, e)}
                  onDoubleClick={() => openFsEntry(node)}
                >
                  <span className="w95-details-row__name">
                    <img
                      src={iconSrcForFsNode(node)}
                      alt=""
                      width={16}
                      height={16}
                      draggable={false}
                    />
                    <span className="w95-details-row__desc">{node.name}</span>
                  </span>
                  <span className="w95-exp-details-num">
                    {node.kind === 'folder' ? '' : formatFsSize(node.size, locale)}
                  </span>
                  <span className="w95-details-row__desc">{typeLabelForNode(node)}</span>
                  <span className="w95-details-row__desc">
                    {formatFsModified(node.updatedAt, locale)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : viewMode === 'small' ? (
          <div className="w95-icon-list-small">
            {fsEntries.map((node) => (
              <button
                key={node.id}
                type="button"
                data-item-key={node.id}
                data-desktop-drop={node.kind === 'folder' ? 'folder' : undefined}
                data-fs-id={node.kind === 'folder' ? node.id : undefined}
                className={`w95-small-icon${selectedKeys.has(node.id) ? ' w95-small-icon--selected' : ''}${
                  isNodeCut(clipboard, node.id) ? ' w95-item--cut' : ''
                }`}
                onPointerDown={(e) => {
                  shellRef.current?.focus()
                  handleFsPointerDown(node, e)
                }}
                onPointerMove={(e) => handleFsPointerMove(node, e)}
                onPointerUp={(e) => handleFsPointerUp(node, e)}
                onPointerCancel={(e) => handleFsPointerUp(node, e)}
                onDoubleClick={() => openFsEntry(node)}
              >
                <img
                  src={iconSrcForFsNode(node)}
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                />
                <span>{node.name}</span>
              </button>
            ))}
          </div>
        ) : (
          renderFsLarge()
        )}
        {viewMarquee ? (
          <div
            className="w95-explorer-marquee"
            style={{
              left: viewMarquee.x,
              top: viewMarquee.y,
              width: viewMarquee.width,
              height: viewMarquee.height,
            }}
            aria-hidden="true"
          />
        ) : null}
      </div>

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">
            {selectedKeys.size > 0
              ? t('explorer.statusSelected', { count: selectedKeys.size })
              : t('status.objects', { count: objectCount })}
          </div>
          <div className="w95-statusbar__pane w95-statusbar__pane--size w95-tray">
            {folderId
              ? formatFsSize(
                  (selectedFsEntries.length > 0 ? selectedFsEntries : fsEntries).reduce(
                    (sum, n) => sum + (n.kind === 'folder' ? 0 : n.size),
                    0,
                  ),
                  locale,
                )
              : null}
          </div>
          <Win95ShellStatusZone label={t('app.computer.title')} />
        </div>
      ) : null}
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
      {renameNodeId
        ? (() => {
            const target = readNode(renameNodeId)
            if (!target) return null
            return (
              <Win95RenameDialog
                initialName={target.name}
                isFolder={target.kind === 'folder'}
                iconSrc={iconSrcForFsNode(target)}
                onSubmit={(nextName) => {
                  renameNode(target.id, nextName)
                  setRenameNodeId(null)
                }}
                onCancel={() => setRenameNodeId(null)}
              />
            )
          })()
        : null}
      {pendingShortcut ? (
        <Win95ShortcutDialog
          onConfirm={() => {
            for (const item of pendingShortcut.items) {
              createFile({
                parentId: pendingShortcut.targetFolderId,
                name: formatShortcutName(t(item.labelKey), locale),
                kind: 'shortcut',
                content: encodeShortcutContent({
                  iconSrc: item.iconSrc,
                  targetAppId: item.targetAppId,
                  folderId: item.folderId,
                  special: item.id === 'floppy' ? 'floppy' : undefined,
                }),
              })
            }
            setPendingShortcut(null)
          }}
          onCancel={() => setPendingShortcut(null)}
        />
      ) : null}
      {floppyErrorOpen
        ? createPortal(
            <Win95Dialog
              title={t('floppy.errorTitle')}
              dialogClassName="w95-alert__panel"
              onClose={() => setFloppyErrorOpen(false)}
            >
              <div className="w95-alert__content">
                <img
                  className="w95-alert-icon"
                  src="/icons/diskette.png"
                  alt=""
                  width={32}
                  height={32}
                  draggable={false}
                />
                <p className="w95-alert__message">{t('floppy.errorMessage')}</p>
              </div>
              <div className="w95-alert__actions">
                <Win95Button
                  className="w95-btn--default"
                  onClick={() => {
                    setFloppyErrorOpen(false)
                    scheduleWithBusy('wait', 360, () => {
                      playSound('chord')
                      setFloppyErrorOpen(true)
                    })
                  }}
                >
                  {t('floppy.retry')}
                </Win95Button>
                <Win95Button onClick={() => setFloppyErrorOpen(false)}>
                  {t('common.cancel')}
                </Win95Button>
              </div>
            </Win95Dialog>,
            document.body,
          )
        : null}
    </div>
  )
}