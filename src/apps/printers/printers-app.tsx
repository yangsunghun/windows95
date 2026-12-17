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
import { Win95Alert } from '../../components/win95-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95IconLabel } from '../../components/win95-icon-label'
import type { MenubarMenu } from '../../components/win95-menubar'
import { Win95ShortcutDialog } from '../../components/win95-shortcut-dialog'
import {
  Win95CheckGlyph,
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
import { Win95Select, type Win95SelectOption } from '../../components/win95-select'
import { FS_FOLDER_ID } from '../../fs'
import {
  clearFsDropHighlight,
  paintFsDropHighlight,
  readFsPointerDrop,
  readShortcutDropFolder,
} from '../../fs/drop-target'
import { encodeShortcutContent, formatShortcutName } from '../../fs/fs-launch'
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
import type { AppWindowProps } from '../types'

type ViewMode = 'large' | 'small' | 'details'

type PrinterEntry = {
  id: string
  name: string
  port: string
  isDefault: boolean
}

type PrinterGridItem = {
  id: string
  label: string
  iconSrc: string
  printer?: PrinterEntry
}

const STORAGE_KEY = 'w95.printers.v1'
const LAYOUT_KEY = '__printers__'

const DEFAULT_PRINTERS: PrinterEntry[] = [
  { id: 'hp-4l', name: 'HP LaserJet 4L', port: 'LPT1:', isDefault: true },
]

const PRINTER_MODELS: readonly string[] = [
  'HP LaserJet 4L',
  'HP DeskJet 660C',
  'Samsung MyLaser ML-60H',
  'Epson Stylus Color II',
  'Canon BJC-4000',
  'Generic / Text Only',
]

const PRINTER_PORTS: readonly string[] = ['LPT1:', 'LPT2:', 'COM1:', 'FILE:']

function loadPrinters(): PrinterEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PRINTERS
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PRINTERS
    return parsed.filter(
      (p): p is PrinterEntry =>
        p &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        typeof p.port === 'string' &&
        typeof p.isDefault === 'boolean',
    )
  } catch {
    return DEFAULT_PRINTERS
  }
}

function savePrinters(list: PrinterEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // ignore storage quota errors
  }
}

export function PrintersApp({ close, openApp }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { createFile } = useFs()
  const [printers, setPrinters] = useState<PrinterEntry[]>(loadPrinters)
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
  const [pendingShortcut, setPendingShortcut] = useState<{
    targetFolderId: string
    items: PrinterGridItem[]
  } | null>(null)

  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardModel, setWizardModel] = useState<string>(PRINTER_MODELS[1])
  const [wizardPort, setWizardPort] = useState<string>(PRINTER_PORTS[0])

  const [inspectPrinterId, setInspectPrinterId] = useState<string | null>(null)
  const [testAlert, setTestAlert] = useState<string | null>(null)

  const shellRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const marqueeOriginRef = useRef<{ x: number; y: number } | null>(null)
  const dragRef = useRef<{
    itemId: string
    itemIds: string[]
    startX: number
    startY: number
    offsetX: number
    offsetY: number
    ghostOffsets: Record<string, { x: number; y: number }>
    moved: boolean
  } | null>(null)

  useEffect(() => {
    savePrinters(printers)
  }, [printers])

  const allItems: PrinterGridItem[] = useMemo(
    () => [
      { id: 'add-printer', label: t('printers.addPrinter'), iconSrc: '/icons/folder-printers.png' },
      ...printers.map((printer) => ({
        id: printer.id,
        label: printer.name,
        iconSrc: '/icons/printer.png',
        printer,
      })),
    ],
    [printers, t],
  )
  const allItemIds = useMemo(() => allItems.map((item) => item.id), [allItems])
  const autoArrange = iconLayout[LAYOUT_KEY]?.autoArrange ?? false

  const resolvedPositions = useMemo<Record<string, IconPoint>>(() => {
    if (viewMode !== 'large') return {}
    const width = viewWidth || 280
    const slot = iconLayout[LAYOUT_KEY] ?? { autoArrange: false, positions: {} }
    const idSet = new Set(allItemIds)
    const kept: Record<string, IconPoint> = {}
    for (const [id, point] of Object.entries(slot.positions)) {
      if (idSet.has(id)) kept[id] = point
    }
    if (slot.autoArrange) {
      return gridPositions(orderByPosition(allItemIds, kept), width)
    }
    const positions: Record<string, IconPoint> = { ...kept }
    const used = Object.values(positions)
    for (const id of allItemIds) {
      if (!positions[id]) {
        const point = nextFreePoint(used, width)
        positions[id] = point
        used.push(point)
      }
    }
    return positions
  }, [allItemIds, iconLayout, viewMode, viewWidth])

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

  const selectedItems = allItems.filter((item) => selectedIds.has(item.id))
  const selectedPrinters = selectedItems
    .map((item) => item.printer)
    .filter((p): p is PrinterEntry => Boolean(p))
  const selectedPrinter = selectedPrinters.length === 1 && selectedItems.length === 1 ? selectedPrinters[0] : null
  const primarySelectedId = selectedItems[0]?.id ?? null
  const inspectedPrinter = printers.find((p) => p.id === inspectPrinterId) ?? null

  const clearSelection = () => {
    setSelectedIds((prev) => (prev.size === 0 ? prev : new Set()))
  }

  const selectSingle = (id: string, additive = false) => {
    setSelectedIds((prev) => {
      if (!additive) return new Set([id])
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const setDefaultPrinter = (id: string) => {
    setPrinters((prev) => prev.map((p) => ({ ...p, isDefault: p.id === id })))
    playSound('ding')
  }

  const deletePrinters = (ids: string[]) => {
    const idSet = new Set(ids)
    setPrinters((prev) => {
      const next = prev.filter((p) => !idSet.has(p.id))
      if (next.length > 0 && !next.some((p) => p.isDefault)) {
        next[0] = { ...next[0], isDefault: true }
      }
      return next
    })
    setSelectedIds((prev) => {
      const next = new Set(prev)
      for (const id of ids) next.delete(id)
      return next
    })
    if (inspectPrinterId && idSet.has(inspectPrinterId)) setInspectPrinterId(null)
  }

  const handleInstallPrinter = () => {
    const id = `prt-${Date.now()}`
    const suffixCount = printers.filter((p) => p.name.startsWith(wizardModel)).length
    const finalName = suffixCount > 0 ? `${wizardModel} (${suffixCount + 1})` : wizardModel
    setPrinters((prev) => [
      ...prev,
      { id, name: finalName, port: wizardPort, isDefault: prev.length === 0 },
    ])
    setWizardOpen(false)
    setSelectedIds(new Set([id]))
    setFocusedId(id)
    playSound('chimes')
  }

  const handleTestPrint = (printer: PrinterEntry) => {
    playSound('chimes')
    setTestAlert(t('printers.testPageDone', { name: printer.name, port: printer.port }))
  }

  const arrangeByName = () => {
    if (viewMode !== 'large' || viewWidth <= 0) return
    setIconLayout((prev) => {
      const slot = prev[LAYOUT_KEY] ?? { autoArrange: false, positions: {} }
      const next = { ...prev, [LAYOUT_KEY]: { ...slot, positions: gridPositions(allItemIds, viewWidth) } }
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
            ? gridPositions(orderByPosition(allItemIds, slot.positions), viewWidth)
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
        [LAYOUT_KEY]: { autoArrange: false, positions: lineUpPositions(allItemIds, slot.positions, viewWidth) },
      }
      saveIconLayout(next)
      return next
    })
  }

  const placeInsideView = (
    clientX: number,
    clientY: number,
    drag: {
      itemId: string
      itemIds: string[]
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
          reorderToCell(allItemIds, current.positions, drag.itemId, point, width),
          width,
        )
      } else if (drag.itemIds.length > 1) {
        positions = { ...current.positions }
        for (const id of drag.itemIds) {
          const orig = current.positions[id] ?? resolvedPositions[id] ?? { x: 0, y: 0 }
          positions[id] = {
            x: Math.min(2000, Math.max(0, Math.round(orig.x + dx))),
            y: Math.min(2000, Math.max(0, Math.round(orig.y + dy))),
          }
        }
      } else {
        positions = { ...current.positions, [drag.itemId]: point }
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

  const paintDropHover = (clientX: number, clientY: number) => {
    const drop = readFsPointerDrop(clientX, clientY, '__shortcut_source__')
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

  const handleItemPointerDown = (
    item: PrinterGridItem,
    event: PointerEvent<HTMLButtonElement>,
  ) => {
    if (event.button !== 0) return
    event.stopPropagation()
    shellRef.current?.focus()
    setFocusedId(item.id)
    const additive = event.ctrlKey || event.metaKey
    if (additive) {
      selectSingle(item.id, true)
      return
    }
    const alreadySelected = selectedIds.has(item.id)
    if (!alreadySelected) {
      selectSingle(item.id, false)
    }
    const dragIds = alreadySelected
      ? allItems.filter((entry) => selectedIds.has(entry.id)).map((entry) => entry.id)
      : [item.id]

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
      ghostOffsets[item.id] = { x: rect.left - event.clientX, y: rect.top - event.clientY }
    }

    dragRef.current = {
      itemId: item.id,
      itemIds: dragIds,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      ghostOffsets,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handleItemPointerMove = (
    item: PrinterGridItem,
    event: PointerEvent<HTMLButtonElement>,
  ) => {
    const drag = dragRef.current
    if (!drag || drag.itemId !== item.id) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    setDragGhosts(
      drag.itemIds.flatMap((id) => {
        const entry = allItems.find((candidate) => candidate.id === id)
        if (!entry) return []
        const off = drag.ghostOffsets[id] ?? { x: -drag.offsetX, y: -drag.offsetY }
        return [
          {
            key: id,
            iconSrc: entry.iconSrc,
            name: entry.label,
            x: event.clientX + off.x,
            y: event.clientY + off.y,
          },
        ]
      }),
    )
    paintDropHover(event.clientX, event.clientY)
  }

  const handleItemPointerUp = (
    item: PrinterGridItem,
    event: PointerEvent<HTMLButtonElement>,
  ) => {
    if (dragRef.current?.itemId !== item.id) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    const drag = dragRef.current
    dragRef.current = null
    clearDropHover()
    setDragGhosts([])
    if (!drag.moved) {
      if (!(event.ctrlKey || event.metaKey)) {
        selectSingle(drag.itemId, false)
      }
      return
    }
    const placed = placeInsideView(event.clientX, event.clientY, drag)
    if (!placed) {
      const targetFolderId = readShortcutDropFolder(event.clientX, event.clientY)
      if (targetFolderId) {
        const items = drag.itemIds
          .map((id) => allItems.find((entry) => entry.id === id))
          .filter((entry): entry is PrinterGridItem => Boolean(entry))
        if (items.length > 0) {
          setPendingShortcut({ targetFolderId, items })
        }
      }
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

  const handleShellKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const mod = event.ctrlKey || event.metaKey
    if (mod && !event.altKey && event.key.toLowerCase() === 'a') {
      event.preventDefault()
      setSelectedIds(new Set(allItemIds))
      return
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
      const nextKey = findSpatialNeighbor(items, focusedId, event.key)
      if (nextKey) {
        setFocusedId(nextKey)
        if (!event.ctrlKey) selectSingle(nextKey, false)
        const targetBtn = el.querySelector<HTMLElement>(
          `[data-item-key="${CSS.escape(nextKey)}"]`,
        )
        targetBtn?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
      return
    }
    if (event.ctrlKey || event.altKey || event.metaKey) return
    if (event.key === 'Delete' && selectedPrinters.length > 0) {
      event.preventDefault()
      deletePrinters(selectedPrinters.map((p) => p.id))
      return
    }
    if (event.key === 'Enter' && primarySelectedId) {
      event.preventDefault()
      if (primarySelectedId === 'add-printer') setWizardOpen(true)
      else setInspectPrinterId(primarySelectedId)
    }
  }

  const cycleViewMode = () => {
    setViewMode((prev) => (prev === 'large' ? 'small' : prev === 'small' ? 'details' : 'large'))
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
      key: 'printers',
      label: t('computer.printers'),
      iconSrc: '/icons/folder-printers-small.png',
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
      key: 'recycle',
      label: t('app.recycle.title'),
      iconSrc: '/icons/recycle-bin-small.png',
      onSelect: () => openApp('recycle'),
    },
  ]

  const menus: MenubarMenu[] = [
    {
      id: 'file',
      label: t('menu.file'),
      items: [
        {
          label: t('menu.open'),
          disabled: !primarySelectedId,
          onSelect: () => {
            if (primarySelectedId === 'add-printer') setWizardOpen(true)
            else if (selectedPrinter) setInspectPrinterId(selectedPrinter.id)
          },
        },
        {
          label: t('printers.setDefault'),
          disabled: !selectedPrinter || selectedPrinter.isDefault,
          onSelect: () => {
            if (selectedPrinter) setDefaultPrinter(selectedPrinter.id)
          },
        },
        {
          label: t('printers.printTest'),
          disabled: !selectedPrinter,
          onSelect: () => {
            if (selectedPrinter) handleTestPrint(selectedPrinter)
          },
        },
        { type: 'divider' },
        {
          label: t('ctx.delete'),
          disabled: selectedPrinters.length === 0,
          onSelect: () => deletePrinters(selectedPrinters.map((p) => p.id)),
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
          label: t('menu.selectAll'),
          shortcut: 'Ctrl+A',
          onSelect: () => setSelectedIds(new Set(allItemIds)),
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
        { label: t('menu.upOneLevel'), onSelect: () => openApp('computer') },
        { type: 'divider' },
        { label: t('app.computer.title'), onSelect: () => openApp('computer') },
        { label: t('app.explorer.short'), onSelect: () => openApp('explorer') },
      ],
    },
    {
      id: 'favorites',
      label: t('explorer.menuFavorites'),
      items: [{ label: t('app.ie.title'), onSelect: () => openApp('internet-explorer') }],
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

  const modelOptions: Win95SelectOption<string>[] = PRINTER_MODELS.map((m) => ({
    value: m,
    label: m,
  }))
  const portOptions: Win95SelectOption<string>[] = PRINTER_PORTS.map((port) => ({
    value: port,
    label: port,
  }))

  const largeCanvasSize = viewMode === 'large' ? canvasSize(resolvedPositions) : null

  return (
    <div
      ref={shellRef}
      className="w95-shell-app"
      tabIndex={-1}
      style={{ outline: 'none' }}
      onKeyDown={handleShellKeyDown}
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
              onClick={() => openApp('computer')}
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
              disabled
            />

            <Win95RebarSeparator />

            <Win95RebarToolButton
              icon={<Win95ExplorerToolSprite name="delete" />}
              label={t('explorer.tbDelete')}
              title={t('ctx.delete')}
              disabled={selectedPrinters.length === 0}
              onClick={() => deletePrinters(selectedPrinters.map((p) => p.id))}
            />
            <Win95RebarToolButton
              icon={<Win95ExplorerToolSprite name="properties" />}
              label={t('explorer.tbProperties')}
              disabled={!selectedPrinter}
              onClick={() => {
                if (selectedPrinter) setInspectPrinterId(selectedPrinter.id)
              }}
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
            iconSrc="/icons/folder-printers-small.png"
            text={t('computer.printers')}
            locations={addressLocations}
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
        {viewMode === 'details' ? (
          <>
            <div className="w95-details-header">
              <span className="w95-bevel-out">{t('menu.colName')}</span>
              <span className="w95-bevel-out">{t('menu.colDesc')}</span>
            </div>
            <div className="w95-details-body">
              {allItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-item-key={item.id}
                  className={`w95-details-row${selectedIds.has(item.id) ? ' w95-details-row--selected' : ''}`}
                  onMouseDown={(e) => {
                    e.stopPropagation()
                    shellRef.current?.focus()
                    selectSingle(item.id, e.ctrlKey || e.metaKey)
                    setFocusedId(item.id)
                  }}
                  onDoubleClick={() => {
                    if (item.printer) setInspectPrinterId(item.printer.id)
                    else setWizardOpen(true)
                  }}
                >
                  <span className="w95-details-row__name">
                    <img
                      src={item.printer ? '/icons/printer.png' : '/icons/folder-printers-small.png'}
                      alt=""
                      width={16}
                      height={16}
                      draggable={false}
                    />
                    <span>{item.label}</span>
                  </span>
                  <span className="w95-details-row__desc">
                    {item.printer
                      ? `${item.printer.port} · ${t('printers.statusReady')}${item.printer.isDefault ? ` (${t('printers.defaultBadge')})` : ''}`
                      : t('printers.wizardTitle')}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : viewMode === 'small' ? (
          <div className="w95-icon-list-small">
            {allItems.map((item) => (
              <button
                key={item.id}
                type="button"
                data-item-key={item.id}
                className={`w95-small-icon${selectedIds.has(item.id) ? ' w95-small-icon--selected' : ''}`}
                onMouseDown={(e) => {
                  e.stopPropagation()
                  shellRef.current?.focus()
                  selectSingle(item.id, e.ctrlKey || e.metaKey)
                  setFocusedId(item.id)
                }}
                onDoubleClick={() => {
                  if (item.printer) setInspectPrinterId(item.printer.id)
                  else setWizardOpen(true)
                }}
              >
                <img
                  src={item.printer ? '/icons/printer.png' : '/icons/folder-printers-small.png'}
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div
            ref={canvasRef}
            className="w95-folder-canvas"
            style={{ width: largeCanvasSize?.width ?? 0, height: largeCanvasSize?.height ?? 0 }}
          >
            {allItems.map((item, index) => {
              const point = resolvedPositions[item.id] ?? gridPoint(index, viewWidth || 280)
              return (
                <button
                  key={item.id}
                  type="button"
                  data-item-key={item.id}
                  className={`w95-grid-icon w95-grid-icon--free${selectedIds.has(item.id) ? ' w95-grid-icon--selected' : ''}${focusedId === item.id ? ' w95-grid-icon--focused' : ''}`}
                  style={{ left: point.x, top: point.y }}
                  onPointerDown={(e) => handleItemPointerDown(item, e)}
                  onPointerMove={(e) => handleItemPointerMove(item, e)}
                  onPointerUp={(e) => handleItemPointerUp(item, e)}
                  onPointerCancel={(e) => handleItemPointerUp(item, e)}
                  onDoubleClick={() => {
                    if (item.printer) setInspectPrinterId(item.printer.id)
                    else setWizardOpen(true)
                  }}
                >
                  <span
                    className="w95-icon-glyph"
                    style={{ '--w95-icon-mask': `url("${item.iconSrc}")` } as CSSProperties}
                  >
                    <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} />
                    {item.printer?.isDefault ? (
                      <span className="w95-printer-default-badge" title={t('printers.defaultBadge')}>
                        <Win95CheckGlyph />
                      </span>
                    ) : null}
                  </span>
                  <Win95IconLabel text={item.label} className="w95-grid-icon__label" />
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
              : t('status.objects', { count: printers.length + 1 })}
          </div>
          <div className="w95-statusbar__pane w95-statusbar__pane--size w95-tray">
            {selectedPrinter
              ? `${selectedPrinter.port}${selectedPrinter.isDefault ? ` · ${t('printers.defaultBadge')}` : ''}`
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

      {pendingShortcut ? (
        <Win95ShortcutDialog
          onConfirm={() => {
            for (const item of pendingShortcut.items) {
              createFile({
                parentId: pendingShortcut.targetFolderId,
                name: formatShortcutName(item.label, locale),
                kind: 'shortcut',
                content: encodeShortcutContent({
                  iconSrc: item.iconSrc,
                  targetAppId: 'printers',
                }),
              })
            }
            setPendingShortcut(null)
          }}
          onCancel={() => setPendingShortcut(null)}
        />
      ) : null}

      {/* Add Printer Wizard Modal */}
      {wizardOpen
        ? createPortal(
            <Win95Dialog
              title={t('printers.wizardTitle')}
              dialogClassName="w95-printer-dialog"
              bodyClassName="w95-printer-dialog__body"
              onClose={() => setWizardOpen(false)}
            >
              <div className="w95-printer-dialog__top">
                <img src="/icons/printer.png" alt="" width={32} height={32} draggable={false} />
                <p className="w95-mouse-desc">{t('printers.wizardIntro')}</p>
              </div>
              <div className="w95-net-form">
                <span>{t('printers.modelLabel')}</span>
                <Win95Select
                  aria-label={t('printers.modelLabel')}
                  value={wizardModel}
                  options={modelOptions}
                  width="100%"
                  onChange={setWizardModel}
                />
                <span>{t('printers.portLabel')}</span>
                <Win95Select
                  aria-label={t('printers.portLabel')}
                  value={wizardPort}
                  options={portOptions}
                  width="100%"
                  onChange={setWizardPort}
                />
              </div>
              <div className="w95-printer-dialog__actions">
                <Win95Button className="w95-btn--default" onClick={handleInstallPrinter}>
                  {t('printers.btnInstall')}
                </Win95Button>
                <Win95Button onClick={() => setWizardOpen(false)}>
                  {t('common.cancel')}
                </Win95Button>
              </div>
            </Win95Dialog>,
            document.body,
          )
        : null}

      {/* Printer Queue / Details Modal */}
      {inspectedPrinter
        ? createPortal(
            <Win95Dialog
              title={inspectedPrinter.name}
              dialogClassName="w95-printer-dialog"
              bodyClassName="w95-printer-dialog__body"
              onClose={() => setInspectPrinterId(null)}
            >
              <div className="w95-printer-dialog__top">
                <img src="/icons/printer.png" alt="" width={32} height={32} draggable={false} />
                <div>
                  <div>
                    <strong>{inspectedPrinter.name}</strong>
                  </div>
                  <div className="w95-mouse-hint">
                    {t('printers.portLabel')} {inspectedPrinter.port} · {t('printers.statusReady')}
                  </div>
                </div>
              </div>
              <div className="w95-printer-queue w95-bevel-in">
                <div className="w95-printer-queue__empty">{t('printers.queueEmpty')}</div>
              </div>
              <div className="w95-printer-dialog__actions">
                <Win95Button onClick={() => handleTestPrint(inspectedPrinter)}>
                  {t('printers.printTest')}
                </Win95Button>
                {!inspectedPrinter.isDefault ? (
                  <Win95Button onClick={() => setDefaultPrinter(inspectedPrinter.id)}>
                    {t('printers.setDefault')}
                  </Win95Button>
                ) : null}
                <Win95Button
                  className="w95-btn--default"
                  onClick={() => setInspectPrinterId(null)}
                >
                  {t('common.close')}
                </Win95Button>
              </div>
            </Win95Dialog>,
            document.body,
          )
        : null}

      {testAlert ? (
        <Win95Alert
          title={t('app.printers.title')}
          message={testAlert}
          type="info"
          onClose={() => setTestAlert(null)}
        />
      ) : null}
    </div>
  )
}
