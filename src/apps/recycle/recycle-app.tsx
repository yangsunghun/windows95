import {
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
import { Win95IconLabel } from '../../components/win95-icon-label'
import type { MenubarMenu } from '../../components/win95-menubar'
import { Win95ShortcutBadge } from '../../components/win95-shortcut-dialog'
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
import { FS_FOLDER_ID, type FsNode } from '../../fs'
import {
  clearFsDropHighlight,
  paintFsDropHighlight,
  readFsPointerDrop,
  readShortcutDropFolder,
} from '../../fs/drop-target'
import { formatFsSize, fsNodeTypeKey } from '../../fs/fs-format'
import { iconSrcForFsNode } from '../../fs/fs-launch'
import { formatPathLabel } from '../../fs/fs-path'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import { scheduleWithBusy } from '../../lib/busy-cursor'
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
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

const LAYOUT_KEY = FS_FOLDER_ID.TRASH

export function RecycleApp({ close, openApp, openFsNode }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { listChildren, nodes, canUndo, moveNode, restoreFromTrash, emptyTrash, undo } = useFs()
  const items = useMemo(() => listChildren(FS_FOLDER_ID.TRASH), [listChildren])
  const itemIds = useMemo(() => items.map((item) => item.id), [items])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showToolbar, setShowToolbar] = useState(true)
  const [showAddressBar, setShowAddressBar] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [iconLayout, setIconLayout] = useState(loadIconLayout)
  const [viewWidth, setViewWidth] = useState(0)
  const [viewMarquee, setViewMarquee] = useState<{
    x: number
    y: number
    width: number
    height: number
  } | null>(null)
  const [dragGhosts, setDragGhosts] = useState<
    { key: string; iconSrc: string; name: string; x: number; y: number }[]
  >([])

  const shellRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const marqueeOriginRef = useRef<{ x: number; y: number } | null>(null)
  const dragRef = useRef<{
    nodeId: string
    nodeIds: string[]
    startX: number
    startY: number
    offsetX: number
    offsetY: number
    ghostOffsets: Record<string, { x: number; y: number }>
    moved: boolean
  } | null>(null)

  const autoArrange = iconLayout[LAYOUT_KEY]?.autoArrange ?? false

  const resolvedPositions = useMemo<Record<string, IconPoint>>(() => {
    if (viewMode !== 'large') return {}
    const width = viewWidth || 280
    const slot = iconLayout[LAYOUT_KEY] ?? { autoArrange: false, positions: {} }
    const idSet = new Set(itemIds)
    const kept: Record<string, IconPoint> = {}
    for (const [id, point] of Object.entries(slot.positions)) {
      if (idSet.has(id)) kept[id] = point
    }
    if (slot.autoArrange) {
      return gridPositions(orderByPosition(itemIds, kept), width)
    }
    const positions: Record<string, IconPoint> = { ...kept }
    const used = Object.values(positions)
    for (const id of itemIds) {
      if (!positions[id]) {
        const point = nextFreePoint(used, width)
        positions[id] = point
        used.push(point)
      }
    }
    return positions
  }, [iconLayout, itemIds, viewMode, viewWidth])

  useLayoutEffect(() => {
    const el = viewRef.current
    if (!el) return
    const measure = () => setViewWidth(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [viewMode])

  useEffect(() => {
    if (viewMode !== 'large' || viewWidth <= 0) return
    const slot = iconLayout[LAYOUT_KEY]
    if (slot && sameIconPositions(slot.positions, resolvedPositions)) return
    saveIconLayout({
      ...iconLayout,
      [LAYOUT_KEY]: { autoArrange, positions: resolvedPositions },
    })
  }, [autoArrange, iconLayout, resolvedPositions, viewMode, viewWidth])

  const selectedItems = items.filter((item) => selectedIds.has(item.id))

  const totalBytes = (selectedItems.length > 0 ? selectedItems : items).reduce(
    (sum, item) => sum + (item.kind === 'folder' ? 0 : item.size),
    0,
  )

  const clearSelection = () => {
    setSelectedIds((prev) => (prev.size === 0 ? prev : new Set()))
  }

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
    setSelectedIds(new Set(itemIds))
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

  const arrangeByName = () => {
    if (viewMode !== 'large' || viewWidth <= 0) return
    setIconLayout((prev) => {
      const slot = prev[LAYOUT_KEY] ?? { autoArrange: false, positions: {} }
      const next = { ...prev, [LAYOUT_KEY]: { ...slot, positions: gridPositions(itemIds, viewWidth) } }
      saveIconLayout(next)
      return next
    })
  }

  const toggleAutoArrange = () => {
    if (viewMode !== 'large' || viewWidth <= 0) return
    setIconLayout((prev) => {
      const slot = prev[LAYOUT_KEY] ?? { autoArrange: false, positions: {} }
      const enabled = !slot.autoArrange
      const next = {
        ...prev,
        [LAYOUT_KEY]: {
          autoArrange: enabled,
          positions: enabled
            ? gridPositions(orderByPosition(itemIds, slot.positions), viewWidth)
            : slot.positions,
        },
      }
      saveIconLayout(next)
      return next
    })
  }

  const lineUpIcons = () => {
    if (viewMode !== 'large' || viewWidth <= 0 || autoArrange) return
    setIconLayout((prev) => {
      const slot = prev[LAYOUT_KEY] ?? { autoArrange: false, positions: {} }
      const next = {
        ...prev,
        [LAYOUT_KEY]: { autoArrange: false, positions: lineUpPositions(itemIds, slot.positions, viewWidth) },
      }
      saveIconLayout(next)
      return next
    })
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
      const current = prev[LAYOUT_KEY] ?? { autoArrange: false, positions: {} }
      let positions: Record<string, IconPoint>
      if (current.autoArrange) {
        positions = gridPositions(
          reorderToCell(itemIds, current.positions, drag.nodeId, point, width),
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
      const next = { ...prev, [LAYOUT_KEY]: { ...current, positions } }
      saveIconLayout(next)
      return next
    })
    return true
  }

  const clearDropHover = () => {
    clearFsDropHighlight()
    document.querySelectorAll('.w95-desktop-icon--drop-target').forEach((el) => {
      el.classList.remove('w95-desktop-icon--drop-target')
    })
  }

  const paintDropHover = (clientX: number, clientY: number, dragId: string) => {
    const drop = readFsPointerDrop(clientX, clientY, dragId)
    if (drop.kind !== 'folder') {
      clearDropHover()
      return
    }
    paintFsDropHighlight(clientX, clientY, drop)
    document.querySelectorAll('.w95-desktop-icon--drop-target').forEach((el) => {
      el.classList.remove('w95-desktop-icon--drop-target')
    })
    const hit = document.elementFromPoint(clientX, clientY)
    const icon = hit?.closest<HTMLElement>('.w95-desktop-icon[data-desktop-drop]')
    if (icon && icon.dataset.fsId === drop.id) {
      icon.classList.add('w95-desktop-icon--drop-target')
    }
  }

  const handleItemPointerDown = (node: FsNode, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    event.stopPropagation()
    shellRef.current?.focus()
    setFocusedId(node.id)
    const additive = event.ctrlKey || event.metaKey
    if (additive) {
      selectItem(node.id, true)
      return
    }
    const alreadySelected = selectedIds.has(node.id)
    if (!alreadySelected) {
      selectItem(node.id, false)
    }
    const dragIds = alreadySelected
      ? items.filter((entry) => selectedIds.has(entry.id)).map((entry) => entry.id)
      : [node.id]

    const rect = event.currentTarget.getBoundingClientRect()
    const ghostOffsets: Record<string, { x: number; y: number }> = {}
    const viewEl = viewRef.current
    if (viewEl) {
      for (const id of dragIds) {
        const btn = viewEl.querySelector<HTMLElement>(
          `.w95-grid-icon[data-item-key="${CSS.escape(id)}"]`,
        )
        const r = btn?.getBoundingClientRect() ?? rect
        ghostOffsets[id] = { x: r.left - event.clientX, y: r.top - event.clientY }
      }
    } else {
      ghostOffsets[node.id] = { x: rect.left - event.clientX, y: rect.top - event.clientY }
    }

    dragRef.current = {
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

  const handleItemPointerMove = (node: FsNode, event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.nodeId !== node.id) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    setDragGhosts(
      drag.nodeIds.flatMap((id) => {
        const entry = items.find((item) => item.id === id)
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
    paintDropHover(event.clientX, event.clientY, drag.nodeId)
  }

  const handleItemPointerUp = (node: FsNode, event: PointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.nodeId !== node.id) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    const drag = dragRef.current
    dragRef.current = null
    clearDropHover()
    setDragGhosts([])
    if (!drag.moved) {
      if (!(event.ctrlKey || event.metaKey)) {
        selectItem(drag.nodeId, false)
      }
      return
    }
    const placed = placeInsideView(event.clientX, event.clientY, drag)
    if (placed) return

    const targetFolderId = readShortcutDropFolder(event.clientX, event.clientY)
    if (targetFolderId) {
      let movedAny = false
      for (const id of drag.nodeIds) {
        if (moveNode(id, targetFolderId)) movedAny = true
      }
      if (movedAny) clearSelection()
    }
  }

  const handleViewPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-item-key]')) return
    const wasInactive = Boolean(shellRef.current?.closest('.w95-window--inactive'))
    shellRef.current?.focus()
    if (!wasInactive) {
      clearSelection()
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
    setSelectedIds(next)
  }

  const handleViewPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    marqueeOriginRef.current = null
    setViewMarquee(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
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
        return
      }
    }
    if (!event.altKey && !event.metaKey && isNavDirection(event.key)) {
      const el = viewRef.current
      if (!el) return
      event.preventDefault()
      const viewRect = el.getBoundingClientRect()
      const buttons = Array.from(el.querySelectorAll<HTMLElement>('[data-item-key]'))
      const spatialItems: SpatialItem<string>[] = []
      for (const btn of buttons) {
        const key = btn.dataset.itemKey
        if (!key) continue
        const br = btn.getBoundingClientRect()
        spatialItems.push({
          id: key,
          cx: br.left - viewRect.left + el.scrollLeft + br.width / 2,
          cy: br.top - viewRect.top + el.scrollTop + br.height / 2,
        })
      }
      const nextKey = findSpatialNeighbor(spatialItems, focusedId, event.key)
      if (nextKey) {
        setFocusedId(nextKey)
        if (!event.ctrlKey) selectItem(nextKey, false)
        const targetBtn = el.querySelector<HTMLElement>(
          `[data-item-key="${CSS.escape(nextKey)}"]`,
        )
        targetBtn?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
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
          onSelect: clearSelection,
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
  const largeCanvasSize = viewMode === 'large' ? canvasSize(resolvedPositions) : null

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
        ref={viewRef}
        className={`w95-explorer-view w95-bevel-in${
          viewMode === 'details' ? ' w95-explorer-view--details' : ''
        }`}
        onPointerDown={handleViewPointerDown}
        onPointerMove={handleViewPointerMove}
        onPointerUp={handleViewPointerUp}
        onPointerCancel={handleViewPointerUp}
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
                    data-item-key={node.id}
                    className={`w95-exp-details-row${selected ? ' w95-details-row--selected' : ''}`}
                    onPointerDown={(e) => handleItemPointerDown(node, e)}
                    onPointerMove={(e) => handleItemPointerMove(node, e)}
                    onPointerUp={(e) => handleItemPointerUp(node, e)}
                    onPointerCancel={(e) => handleItemPointerUp(node, e)}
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
                data-item-key={node.id}
                className={`w95-small-icon${selectedIds.has(node.id) ? ' w95-small-icon--selected' : ''}`}
                onPointerDown={(e) => handleItemPointerDown(node, e)}
                onPointerMove={(e) => handleItemPointerMove(node, e)}
                onPointerUp={(e) => handleItemPointerUp(node, e)}
                onPointerCancel={(e) => handleItemPointerUp(node, e)}
                onDoubleClick={() => openFsNode(node.id)}
              >
                <img src={iconSrcForFsNode(node)} alt="" width={16} height={16} draggable={false} />
                <span>{node.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div
            ref={canvasRef}
            className="w95-folder-canvas"
            style={{ width: largeCanvasSize?.width ?? 0, height: largeCanvasSize?.height ?? 0 }}
          >
            {items.map((node, index) => {
              const point = resolvedPositions[node.id] ?? gridPoint(index, viewWidth || 280)
              return (
                <button
                  key={node.id}
                  type="button"
                  data-item-key={node.id}
                  className={`w95-grid-icon w95-grid-icon--free${selectedIds.has(node.id) ? ' w95-grid-icon--selected' : ''}${
                    focusedId === node.id ? ' w95-grid-icon--focused' : ''
                  }`}
                  style={{ left: point.x, top: point.y }}
                  onPointerDown={(e) => handleItemPointerDown(node, e)}
                  onPointerMove={(e) => handleItemPointerMove(node, e)}
                  onPointerUp={(e) => handleItemPointerUp(node, e)}
                  onPointerCancel={(e) => handleItemPointerUp(node, e)}
                  onDoubleClick={() => openFsNode(node.id)}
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
            })}
          </div>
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

      {primarySelected ? (
        <p className="w95-sr-only" aria-live="polite">
          {formatPathLabel(primarySelected.id, nodes)}
        </p>
      ) : null}
    </div>
  )
}
