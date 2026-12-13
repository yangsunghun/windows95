import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { FsMoveErrorAlert } from '../../components/fs-move-error-alert'
import { Win95Button } from '../../components/win95-button'
import { Win95IconLabel } from '../../components/win95-icon-label'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { FS_FOLDER_ID } from '../../fs'
import { formatPathLabel } from '../../fs/fs-path'
import { iconSrcForFsNode } from '../../fs/fs-launch'
import { clearFsDropHighlight, paintFsDropHighlight, readFsPointerDrop } from '../../fs/drop-target'
import { useFs } from '../../fs/use-fs'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import { pulseBusy, scheduleWithBusy } from '../../lib/busy-cursor'
import { playSound } from '../../lib/sound-engine'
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
  const { t } = useI18n()
  const { listChildren, nodes, readNode, moveNode, moveToTrash, renameNode } = useFs()
  const [folderId, setFolderId] = useState<string | null>(() => launchParams?.folderId ?? null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [focusedKey, setFocusedKey] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('large')
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [iconLayout, setIconLayout] = useState(loadIconLayout)
  const [viewWidth, setViewWidth] = useState(0)
  const shellRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const explorerDragRef = useRef<{
    nodeId: string
    startX: number
    startY: number
    offsetX: number
    offsetY: number
    moved: boolean
  } | null>(null)
  const [dragGhost, setDragGhost] = useState<{
    iconSrc: string
    name: string
    x: number
    y: number
  } | null>(null)
  const [moveErrorName, setMoveErrorName] = useState<string | null>(null)
  const [floppyErrorOpen, setFloppyErrorOpen] = useState(false)
  const fsEntries = useMemo(() => (folderId ? listChildren(folderId) : []), [folderId, listChildren])
  const autoArrange = folderId ? (iconLayout[folderId]?.autoArrange ?? false) : false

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
    drag: { nodeId: string; offsetX: number; offsetY: number },
  ): boolean => {
    if (!folderId || viewMode !== 'large') return false
    const view = viewRef.current
    const canvas = canvasRef.current
    if (!view || !canvas) return false
    const hit = document.elementFromPoint(clientX, clientY)
    if (!hit || !view.contains(hit)) return false
    const rect = canvas.getBoundingClientRect()
    const point: IconPoint = {
      x: Math.min(2000, Math.max(0, Math.round(clientX - drag.offsetX - rect.left))),
      y: Math.min(2000, Math.max(0, Math.round(clientY - drag.offsetY - rect.top))),
    }
    const width = viewWidth || view.clientWidth
    setIconLayout((prev) => {
      const current = prev[folderId] ?? { autoArrange: false, positions: {} }
      const positions = current.autoArrange
        ? gridPositions(
            reorderToCell(
              fsEntries.map((entry) => entry.id),
              current.positions,
              drag.nodeId,
              point,
              width,
            ),
            width,
          )
        : { ...current.positions, [drag.nodeId]: point }
      const next = { ...prev, [folderId]: { ...current, positions } }
      saveIconLayout(next)
      return next
    })
    return true
  }

  const finishExplorerDrag = (clientX: number, clientY: number) => {
    const drag = explorerDragRef.current
    explorerDragRef.current = null
    clearDesktopDropHover()
    setDragGhost(null)
    if (!drag?.moved) return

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
      moveToTrash(drag.nodeId)
      setSelectedKey(null)
      return
    }
    if (drop.kind === 'folder' && drop.id !== folderId) {
      const node = readNode(drag.nodeId)
      if (node && (drop.id === node.id || drop.id === node.parentId)) {
        showSameFolderError()
        return
      }
      if (moveNode(drag.nodeId, drop.id)) setSelectedKey(null)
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
      if (moveNode(drag.nodeId, FS_FOLDER_ID.DESKTOP)) setSelectedKey(null)
    }
  }

  const handleFsPointerDown = (node: FsNode, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    event.stopPropagation()
    setSelectedKey(node.id)
    setFocusedKey(node.id)
    const rect = event.currentTarget.getBoundingClientRect()
    explorerDragRef.current = {
      nodeId: node.id,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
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
    setDragGhost({
      iconSrc: iconSrcForFsNode(node),
      name: node.name,
      x: event.clientX - drag.offsetX,
      y: event.clientY - drag.offsetY,
    })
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
    finishExplorerDrag(event.clientX, event.clientY)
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
      setSelectedKey(null)
      return
    }
    setFolderId(folder.parentId)
    setSelectedKey(null)
  }, [folderId, readNode])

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
          setSelectedKey(null)
        })
        return
      }
      if (item.targetAppId) openApp(item.targetAppId)
    },
    [openApp, setFloppyErrorOpen],
  )

  const openFsEntry = useCallback(
    (node: FsNode) => {
      if (node.kind === 'folder') {
        pulseBusy('appstarting', 150)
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
              : !selectedRoot,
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
      arrangeByName,
      autoArrange,
      close,
      folderId,
      fsEntries,
      lineUpIcons,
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
          className={`w95-grid-icon${selectedKey === item.id ? ' w95-grid-icon--selected' : ''}${focusedKey === item.id ? ' w95-grid-icon--focused' : ''}`}
          onMouseDown={(e) => {
            e.stopPropagation()
            setSelectedKey(item.id)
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
      className={`w95-grid-icon${style ? ' w95-grid-icon--free' : ''}${selectedKey === node.id ? ' w95-grid-icon--selected' : ''}${focusedKey === node.id ? ' w95-grid-icon--focused' : ''}`}
      style={style}
      data-desktop-drop={node.kind === 'folder' ? 'folder' : undefined}
      data-fs-id={node.kind === 'folder' ? node.id : undefined}
      onMouseDown={(e) => {
        e.stopPropagation()
        setSelectedKey(node.id)
        setFocusedKey(node.id)
      }}
      onPointerDown={(e) => handleFsPointerDown(node, e)}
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
    <div ref={shellRef} className="w95-shell-app">
      <Win95Menubar menus={menus} />

      <div
        ref={viewRef}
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
      {dragGhost
        ? createPortal(
            <div className="w95-drag-ghost" style={{ left: dragGhost.x, top: dragGhost.y }}>
              <img src={dragGhost.iconSrc} alt="" draggable={false} />
              <span>{dragGhost.name}</span>
            </div>,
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