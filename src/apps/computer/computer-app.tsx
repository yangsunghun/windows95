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
import { Win95IconLabel } from '../../components/win95-icon-label'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { FS_FOLDER_ID } from '../../fs'
import { formatPathLabel } from '../../fs/fs-path'
import { iconSrcForFsNode } from '../../fs/fs-launch'
import { clearFsDropHighlight, paintFsDropHighlight, readFsPointerDrop } from '../../fs/drop-target'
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
  {
    id: 'printers',
    labelKey: 'computer.printers',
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
  const { listChildren, nodes, readNode, moveNode, copyNode, moveToTrash, renameNode } = useFs()
  const clipboard = useFsClipboard()
  const [folderId, setFolderId] = useState<string | null>(() => launchParams?.folderId ?? null)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set())
  const [focusedKey, setFocusedKey] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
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
  const [floppyErrorOpen, setFloppyErrorOpen] = useState(false)
  const fsEntries = useMemo(() => (folderId ? listChildren(folderId) : []), [folderId, listChildren])
  const autoArrange = folderId ? (iconLayout[folderId]?.autoArrange ?? false) : false

  const resolvedPositions = useMemo<Record<string, IconPoint>>(() => {
    if (!folderId || viewMode !== 'large') return {}
    const width = viewWidth || 280
    const ids = fsEntries.map((entry) => entry.id)
    const slot = iconLayout[folderId] ?? { autoArrange: false, positions: {} }
    const idSet = new Set(ids)
    const kept: Record<string, IconPoint> = {}
    for (const [id, point] of Object.entries(slot.positions)) {
      if (idSet.has(id)) kept[id] = point
    }
    if (slot.autoArrange) {
      return gridPositions(orderByPosition(ids, kept), width)
    }
    const positions: Record<string, IconPoint> = { ...kept }
    const used = Object.values(positions)
    for (const id of ids) {
      if (!positions[id]) {
        const point = nextFreePoint(used, width)
        positions[id] = point
        used.push(point)
      }
    }
    return positions
  }, [folderId, fsEntries, iconLayout, viewMode, viewWidth])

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

  const placeInsideFolder = (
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
    if (!folderId || viewMode !== 'large') return false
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
      const current = prev[folderId] ?? { autoArrange: false, positions: {} }
      let positions: Record<string, IconPoint>
      if (current.autoArrange) {
        positions = gridPositions(
          reorderToCell(
            fsEntries.map((entry) => entry.id),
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
      const next = { ...prev, [folderId]: { ...current, positions } }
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

    const placed = placeInsideFolder(clientX, clientY, drag)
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
    if (!drag || drag.nodeId !== node.id) return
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
    if (explorerDragRef.current?.nodeId !== node.id) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    finishExplorerDrag(event.clientX, event.clientY, event.ctrlKey || event.metaKey)
  }

  const handleViewPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement | null
    if (target?.closest('.w95-grid-icon')) return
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
    const buttons = el.querySelectorAll<HTMLElement>('.w95-grid-icon[data-item-key]')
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
    if (!folderId || viewMode !== 'large' || viewWidth <= 0) return
    const slot = iconLayout[folderId]
    if (slot && sameIconPositions(slot.positions, resolvedPositions)) return
    saveIconLayout({
      ...iconLayout,
      [folderId]: { autoArrange, positions: resolvedPositions },
    })
  }, [autoArrange, folderId, iconLayout, resolvedPositions, viewMode, viewWidth])

  const arrangeByName = useCallback(() => {
    if (!folderId || viewMode !== 'large' || viewWidth <= 0) return
    const ids = fsEntries.map((entry) => entry.id)
    setIconLayout((prev) => {
      const slot = prev[folderId] ?? { autoArrange: false, positions: {} }
      const next = { ...prev, [folderId]: { ...slot, positions: gridPositions(ids, viewWidth) } }
      saveIconLayout(next)
      return next
    })
  }, [folderId, fsEntries, viewMode, viewWidth])

  const toggleAutoArrange = useCallback(() => {
    if (!folderId || viewMode !== 'large' || viewWidth <= 0) return
    const ids = fsEntries.map((entry) => entry.id)
    setIconLayout((prev) => {
      const slot = prev[folderId] ?? { autoArrange: false, positions: {} }
      const enabled = !slot.autoArrange
      const next = {
        ...prev,
        [folderId]: {
          autoArrange: enabled,
          positions: enabled ? gridPositions(orderByPosition(ids, slot.positions), viewWidth) : slot.positions,
        },
      }
      saveIconLayout(next)
      return next
    })
  }, [folderId, fsEntries, viewMode, viewWidth])

  const lineUpIcons = useCallback(() => {
    if (!folderId || viewMode !== 'large' || viewWidth <= 0 || autoArrange) return
    const ids = fsEntries.map((entry) => entry.id)
    setIconLayout((prev) => {
      const slot = prev[folderId] ?? { autoArrange: false, positions: {} }
      const next = {
        ...prev,
        [folderId]: { autoArrange: false, positions: lineUpPositions(ids, slot.positions, viewWidth) },
      }
      saveIconLayout(next)
      return next
    })
  }, [autoArrange, folderId, fsEntries, viewMode, viewWidth])

  const objectCount = folderId ? fsEntries.length : ROOT_ITEMS.length

  const goUp = useCallback(() => {
    if (!folderId) return
    const folder = readNode(folderId)
    if (!folder?.parentId) {
      setFolderId(null)
      clearSelectedKeys()
      return
    }
    setFolderId(folder.parentId)
    clearSelectedKeys()
  }, [clearSelectedKeys, folderId, readNode])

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
          setFolderId(targetFolder)
          clearSelectedKeys()
        })
        return
      }
      if (item.targetAppId) openApp(item.targetAppId)
    },
    [clearSelectedKeys, openApp, setFloppyErrorOpen],
  )

  const openFsEntry = useCallback(
    (node: FsNode) => {
      if (node.kind === 'folder') {
        pulseBusy('appstarting', 150)
        setFolderId(node.id)
        clearSelectedKeys()
        return
      }
      openFsNode(node.id)
    },
    [clearSelectedKeys, openFsNode],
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
    const next = window.prompt(t('explorer.renamePrompt'), selectedFs.name)
    if (!next) return
    renameNode(selectedFs.id, next)
  }, [renameNode, selectedFs, selectedFsEntries.length, t])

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
      }
      if (!event.altKey && !event.metaKey && isNavDirection(event.key)) {
        const el = viewRef.current
        if (!el) return
        event.preventDefault()
        const viewRect = el.getBoundingClientRect()
        const buttons = Array.from(el.querySelectorAll<HTMLElement>('.w95-grid-icon[data-item-key]'))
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
            `.w95-grid-icon[data-item-key="${CSS.escape(nextKey)}"]`,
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
      copySelected,
      cutSelected,
      deleteSelected,
      focusedKey,
      folderId,
      fsEntries,
      openFsEntry,
      openRootItem,
      pasteIntoCurrent,
      renameSelected,
      selectAllItems,
      selectSingleKey,
      selectedFsEntries,
      selectedRoots,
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
            label: t('ctx.arrangeIcons'),
            disabled: !folderId || viewMode !== 'large',
            onSelect: arrangeByName,
          },
          {
            label: t('ctx.autoArrange'),
            checked: autoArrange,
            disabled: !folderId || viewMode !== 'large',
            onSelect: toggleAutoArrange,
          },
          {
            label: t('ctx.lineUpIcons'),
            disabled: !folderId || viewMode !== 'large' || autoArrange,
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
      canPaste,
      clearSelectedKeys,
      close,
      copySelected,
      cutSelected,
      folderId,
      lineUpIcons,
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
      showStatusBar,
      t,
      toggleAutoArrange,
      viewMode,
    ],
  )

  const renderRootLarge = () => (
    <div className="w95-icon-grid">
      {ROOT_ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          data-item-key={item.id}
          className={`w95-grid-icon${selectedKeys.has(item.id) ? ' w95-grid-icon--selected' : ''}${focusedKey === item.id ? ' w95-grid-icon--focused' : ''}`}
          onMouseDown={(e) => {
            e.stopPropagation()
            shellRef.current?.focus()
            selectSingleKey(item.id, e.ctrlKey || e.metaKey)
            setFocusedKey(item.id)
          }}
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
      ))}
    </div>
  )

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

  return (
    <div
      ref={shellRef}
      className="w95-shell-app"
      tabIndex={-1}
      style={{ outline: 'none' }}
      onKeyDown={handleShellKeyDown}
    >
      <Win95Menubar menus={menus} />

      <div
        ref={viewRef}
        className={`w95-explorer-view w95-bevel-in${viewMode === 'details' ? ' w95-explorer-view--details' : ''}`}
        onPointerDown={handleViewPointerDown}
        onPointerMove={handleViewPointerMove}
        onPointerUp={handleViewPointerUp}
        onPointerCancel={handleViewPointerUp}
        role="presentation"
      >
        {folderId === null
          ? viewMode === 'large'
            ? renderRootLarge()
            : renderRootLarge()
          : viewMode === 'large'
            ? renderFsLarge()
            : renderFsLarge()}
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
            {t('status.objects', { count: objectCount })}
          </div>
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
      {floppyErrorOpen
        ? createPortal(
            <div className="w95-modal-backdrop" onMouseDown={(e) => e.stopPropagation()}>
              <div className="w95-dialog w95-window-frame w95-alert" role="alertdialog" aria-modal="true">
                <div className="w95-titlebar">
                  <div className="w95-titlebar__title">
                    <span>{t('floppy.errorTitle')}</span>
                  </div>
                  <div className="w95-titlebar__controls">
                    <button
                      type="button"
                      className="w95-titlebtn w95-bevel-out"
                      aria-label={t('common.close')}
                      onClick={() => setFloppyErrorOpen(false)}
                    >
                      ×
                    </button>
                  </div>
                </div>
                <div className="w95-alert__body">
                  <div className="w95-alert__content">
                    <img src="/icons/diskette.png" alt="" width={32} height={32} draggable={false} />
                    <p className="w95-alert__msg">{t('floppy.errorMessage')}</p>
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
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}