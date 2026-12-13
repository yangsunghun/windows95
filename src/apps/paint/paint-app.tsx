import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react'
import { Win95Alert } from '../../components/win95-alert'
import { Win95FileDialog, type FileDialogFilter } from '../../components/win95-file-dialog'
import { Win95Menubar, type MenubarMenu } from '../../components/win95-menubar'
import { FS_FOLDER_ID } from '../../fs'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'
import {
  PAINT_PALETTE_BOTTOM,
  PAINT_PALETTE_TOP,
  drawBresenhamLine,
  drawRoundedRectPath,
  flipCanvas,
  floodFill,
  invertCanvasColors,
  rgbaToHex,
} from './canvas-utils'
import { PaintToolGlyph, type PaintTool } from './tool-icons'

const CANVAS_W = 520
const CANVAS_H = 320
const MAX_HISTORY = 20

const TOOLS: readonly PaintTool[] = [
  'free-select',
  'select',
  'eraser',
  'fill',
  'eyedropper',
  'magnifier',
  'pencil',
  'brush',
  'airbrush',
  'text',
  'line',
  'curve',
  'rect',
  'polygon',
  'ellipse',
  'round-rect',
]

type ShapeFillMode = 'outline' | 'both' | 'fill'

const STROKE_SIZES = [1, 3, 5, 8] as const

export function PaintApp({ close, openApp, launchParams, setTitle }: AppWindowProps) {
  const { locale, t } = useI18n()
  const { readNode, updateContent, createFile } = useFs()
  const launchFileId = launchParams?.fileId
  const [fileDialog, setFileDialog] = useState<'open' | 'save-as' | null>(null)
  const imageFilters: FileDialogFilter[] = [
    { labelKey: 'fileDialog.filterImage', extensions: ['bmp', 'png'] },
  ]
  const [fileId, setFileId] = useState<string | null>(() => {
    if (!launchFileId) return null
    const node = readNode(launchFileId)
    return node?.kind === 'image' ? node.id : null
  })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)

  const historyRef = useRef<ImageData[]>([])
  const historyIdxRef = useRef(-1)
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false })

  const [tool, setTool] = useState<PaintTool>('pencil')
  const [fgColor, setFgColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [strokeSize, setStrokeSize] = useState<number>(3)
  const [shapeMode, setShapeMode] = useState<ShapeFillMode>('outline')
  const [zoom, setZoom] = useState<1 | 2>(1)

  const [showToolbox, setShowToolbox] = useState(true)
  const [showPalette, setShowPalette] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null)
  const [showAbout, setShowAbout] = useState(false)

  const [textDraft, setTextDraft] = useState<{ x: number; y: number; value: string } | null>(
    null,
  )

  const dragRef = useRef<{
    startX: number
    startY: number
    lastX: number
    lastY: number
    primary: string
    secondary: string
  } | null>(null)

  const syncHistoryMeta = useCallback(() => {
    setHistoryMeta({
      canUndo: historyIdxRef.current > 0,
      canRedo: historyIdxRef.current < historyRef.current.length - 1,
    })
  }, [])

  const pushHistory = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    const snapshot = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)
    const next = historyRef.current.slice(0, historyIdxRef.current + 1)
    next.push(snapshot)
    if (next.length > MAX_HISTORY) next.shift()
    historyRef.current = next
    historyIdxRef.current = next.length - 1
    syncHistoryMeta()
  }, [syncHistoryMeta])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    const initial = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)
    historyRef.current = [initial]
    historyIdxRef.current = 0
  }, [])

  const loadImageFromNode = useCallback(
    (nodeId: string) => {
      const node = readNode(nodeId)
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d', { willReadFrequently: true })
      if (!node || node.kind !== 'image' || !ctx) return

      const img = new Image()
      img.onload = () => {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
        ctx.drawImage(img, 0, 0, Math.min(img.width, CANVAS_W), Math.min(img.height, CANVAS_H))
        const snapshot = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)
        historyRef.current = [snapshot]
        historyIdxRef.current = 0
        syncHistoryMeta()
      }
      img.src = node.content
      setFileId(node.id)
      setTitle(`${node.name} - ${t('app.paint.short')}`)
    },
    [readNode, setTitle, syncHistoryMeta, t],
  )

  const loadedLaunchIdRef = useRef<string | null>(null)
  useEffect(() => {
    if (!launchFileId || loadedLaunchIdRef.current === launchFileId) return
    loadedLaunchIdRef.current = launchFileId
    loadImageFromNode(launchFileId)
  }, [launchFileId, loadImageFromNode])

  const handleOpenDialog = useCallback(() => setFileDialog('open'), [])
  const handleSaveAsDialog = useCallback(() => setFileDialog('save-as'), [])

  const canvasToDataUrl = useCallback(() => canvasRef.current?.toDataURL('image/png') ?? '', [])

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current <= 0) return
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    historyIdxRef.current -= 1
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0)
    syncHistoryMeta()
  }, [syncHistoryMeta])

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    historyIdxRef.current += 1
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0)
    syncHistoryMeta()
  }, [syncHistoryMeta])

  const handleClear = useCallback(
    (fillColor: string) => {
      const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.fillStyle = fillColor
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      setTextDraft(null)
      pushHistory()
    },
    [pushHistory],
  )

  const handleSave = useCallback(() => {
    const url = canvasToDataUrl()
    if (!url) return
    if (fileId) {
      updateContent(fileId, url)
      return
    }
    handleSaveAsDialog()
  }, [canvasToDataUrl, fileId, handleSaveAsDialog, updateContent])

  const handleInvert = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    invertCanvasColors(ctx)
    pushHistory()
  }, [pushHistory])

  const handleFlip = useCallback(
    (axis: 'h' | 'v') => {
      const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      flipCanvas(ctx, axis)
      pushHistory()
    },
    [pushHistory],
  )

  const commitTextDraft = useCallback(() => {
    if (!textDraft) return
    const trimmed = textDraft.value
    if (trimmed) {
      const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
      if (ctx) {
        ctx.fillStyle = fgColor
        ctx.font = '14px "Limgul12", "MS Sans Serif", sans-serif'
        ctx.textBaseline = 'top'
        ctx.fillText(trimmed, textDraft.x, textDraft.y)
        pushHistory()
      }
    }
    setTextDraft(null)
  }, [fgColor, pushHistory, textDraft])

  const getCanvasPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(CANVAS_W - 1, Math.floor((event.clientX - rect.left) / zoom)))
    const y = Math.max(0, Math.min(CANVAS_H - 1, Math.floor((event.clientY - rect.top) / zoom)))
    return { x, y }
  }

  const drawShape = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      activeTool: PaintTool,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      primary: string,
      secondary: string,
    ) => {
      ctx.save()
      ctx.strokeStyle = primary
      ctx.fillStyle = shapeMode === 'fill' ? primary : secondary
      ctx.lineWidth = strokeSize
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      if (activeTool === 'line') {
        drawBresenhamLine(ctx, x0, y0, x1, y1, strokeSize, primary)
      } else if (activeTool === 'curve') {
        const cx = (x0 + x1) / 2
        const cy = Math.min(y0, y1) - Math.abs(x1 - x0) * 0.25
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.quadraticCurveTo(cx, cy, x1, y1)
        ctx.stroke()
      } else if (activeTool === 'rect' || activeTool === 'select' || activeTool === 'free-select') {
        const rx = Math.min(x0, x1)
        const ry = Math.min(y0, y1)
        const rw = Math.abs(x1 - x0)
        const rh = Math.abs(y1 - y0)
        if (activeTool === 'select' || activeTool === 'free-select') {
          ctx.setLineDash([4, 3])
          ctx.lineWidth = 1
          ctx.strokeStyle = '#000000'
          ctx.strokeRect(rx + 0.5, ry + 0.5, rw, rh)
        } else {
          if (shapeMode === 'both' || shapeMode === 'fill') ctx.fillRect(rx, ry, rw, rh)
          if (shapeMode === 'outline' || shapeMode === 'both') ctx.strokeRect(rx, ry, rw, rh)
        }
      } else if (activeTool === 'round-rect') {
        drawRoundedRectPath(ctx, x0, y0, x1 - x0, y1 - y0)
        if (shapeMode === 'both' || shapeMode === 'fill') ctx.fill()
        if (shapeMode === 'outline' || shapeMode === 'both') ctx.stroke()
      } else if (activeTool === 'ellipse') {
        const cx = (x0 + x1) / 2
        const cy = (y0 + y1) / 2
        const rx = Math.abs(x1 - x0) / 2
        const ry = Math.abs(y1 - y0) / 2
        ctx.beginPath()
        ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2)
        if (shapeMode === 'both' || shapeMode === 'fill') ctx.fill()
        if (shapeMode === 'outline' || shapeMode === 'both') ctx.stroke()
      } else if (activeTool === 'polygon') {
        const topX = (x0 + x1) / 2
        ctx.beginPath()
        ctx.moveTo(topX, y0)
        ctx.lineTo(x1, y1)
        ctx.lineTo(x0, y1)
        ctx.closePath()
        if (shapeMode === 'both' || shapeMode === 'fill') ctx.fill()
        if (shapeMode === 'outline' || shapeMode === 'both') ctx.stroke()
      }
      ctx.restore()
    },
    [shapeMode, strokeSize],
  )

  const sprayDots = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string) => {
    ctx.fillStyle = color
    const radius = strokeSize * 2 + 4
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2
      const r = Math.random() * radius
      const px = Math.round(x + Math.cos(angle) * r)
      const py = Math.round(y + Math.sin(angle) * r)
      ctx.fillRect(px, py, 1, 1)
    }
  }

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0 && event.button !== 2) return
    event.preventDefault()

    if (textDraft) commitTextDraft()

    const { x, y } = getCanvasPoint(event)
    const isRight = event.button === 2
    const primary = isRight ? bgColor : fgColor
    const secondary = isRight ? fgColor : bgColor
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return

    if (tool === 'magnifier') {
      setZoom((z) => (z === 1 ? 2 : 1))
      return
    }

    if (tool === 'eyedropper') {
      const pixel = ctx.getImageData(x, y, 1, 1).data
      const hex = rgbaToHex(pixel[0], pixel[1], pixel[2])
      if (isRight) setBgColor(hex)
      else setFgColor(hex)
      return
    }

    if (tool === 'fill') {
      if (floodFill(ctx, x, y, primary)) {
        pushHistory()
      }
      return
    }

    if (tool === 'text') {
      setTextDraft({ x, y, value: '' })
      return
    }

    dragRef.current = {
      startX: x,
      startY: y,
      lastX: x,
      lastY: y,
      primary,
      secondary,
    }
    event.currentTarget.setPointerCapture(event.pointerId)

    if (tool === 'pencil') {
      drawBresenhamLine(ctx, x, y, x, y, 1, primary)
    } else if (tool === 'brush') {
      drawBresenhamLine(ctx, x, y, x, y, strokeSize + 2, primary)
    } else if (tool === 'eraser') {
      drawBresenhamLine(ctx, x, y, x, y, strokeSize * 2 + 4, bgColor)
    } else if (tool === 'airbrush') {
      sprayDots(ctx, x, y, primary)
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasPoint(event)
    setCoords({ x, y })

    const drag = dragRef.current
    if (!drag) return

    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    const pctx = previewRef.current?.getContext('2d')
    if (!ctx) return

    if (tool === 'pencil') {
      drawBresenhamLine(ctx, drag.lastX, drag.lastY, x, y, 1, drag.primary)
    } else if (tool === 'brush') {
      drawBresenhamLine(ctx, drag.lastX, drag.lastY, x, y, strokeSize + 2, drag.primary)
    } else if (tool === 'eraser') {
      drawBresenhamLine(ctx, drag.lastX, drag.lastY, x, y, strokeSize * 2 + 4, bgColor)
    } else if (tool === 'airbrush') {
      sprayDots(ctx, x, y, drag.primary)
    } else if (pctx) {
      pctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
      drawShape(pctx, tool, drag.startX, drag.startY, x, y, drag.primary, drag.secondary)
    }

    drag.lastX = x
    drag.lastY = y
  }

  const handlePointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    const { x, y } = getCanvasPoint(event)
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    const pctx = previewRef.current?.getContext('2d')
    if (pctx) pctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

    if (
      ctx &&
      (tool === 'line' ||
        tool === 'curve' ||
        tool === 'rect' ||
        tool === 'polygon' ||
        tool === 'ellipse' ||
        tool === 'round-rect')
    ) {
      drawShape(ctx, tool, drag.startX, drag.startY, x, y, drag.primary, drag.secondary)
    }

    if (tool !== 'select' && tool !== 'free-select') {
      pushHistory()
    }
  }

  const { canUndo, canRedo } = historyMeta

  const menus = useMemo<MenubarMenu[]>(
    () => [
      {
        id: 'file',
        label: t('menu.file'),
        items: [
          {
            label: t('menu.new'),
            onSelect: () => {
              handleClear('#ffffff')
              setFileId(null)
              setTitle(t('app.paint.title'))
            },
          },
          { label: t('menu.open'), onSelect: handleOpenDialog },
          { label: t('menu.save'), shortcut: 'Ctrl+S', onSelect: handleSave },
          { label: t('menu.saveAs'), onSelect: handleSaveAsDialog },
          { type: 'divider' },
          { label: t('menu.exit'), onSelect: close },
        ],
      },
      {
        id: 'edit',
        label: t('menu.edit'),
        items: [
          {
            label: t('menu.undo'),
            shortcut: 'Ctrl+Z',
            disabled: !canUndo,
            onSelect: handleUndo,
          },
          {
            label: t('paint.repeat'),
            shortcut: 'Ctrl+Y',
            disabled: !canRedo,
            onSelect: handleRedo,
          },
        ],
      },
      {
        id: 'view',
        label: t('menu.view'),
        items: [
          {
            label: t('paint.toolbox'),
            checked: showToolbox,
            onSelect: () => setShowToolbox((v) => !v),
          },
          {
            label: t('paint.colorBox'),
            checked: showPalette,
            onSelect: () => setShowPalette((v) => !v),
          },
          {
            label: t('menu.statusBar'),
            checked: showStatusBar,
            onSelect: () => setShowStatusBar((v) => !v),
          },
          { type: 'divider' },
          {
            label: t('paint.zoom2x'),
            checked: zoom === 2,
            onSelect: () => setZoom((z) => (z === 1 ? 2 : 1)),
          },
        ],
      },
      {
        id: 'image',
        label: t('paint.menuImage'),
        items: [
          { label: t('paint.flipH'), onSelect: () => handleFlip('h') },
          { label: t('paint.flipV'), onSelect: () => handleFlip('v') },
          { type: 'divider' },
          { label: t('paint.invertColors'), onSelect: handleInvert },
          { label: t('paint.clearImage'), onSelect: () => handleClear(bgColor) },
        ],
      },
      {
        id: 'help',
        label: t('menu.help'),
        items: [
          { label: t('menu.helpTopics'), onSelect: () => openApp('help') },
          { type: 'divider' },
          { label: t('paint.about'), onSelect: () => setShowAbout(true) },
        ],
      },
    ],
    [
      bgColor,
      canRedo,
      canUndo,
      close,
      handleClear,
      handleFlip,
      handleInvert,
      handleOpenDialog,
      handleRedo,
      handleSave,
      handleSaveAsDialog,
      handleUndo,
      openApp,
      setTitle,
      showPalette,
      showStatusBar,
      showToolbox,
      t,
      zoom,
    ],
  )

  const isShapeTool =
    tool === 'rect' || tool === 'polygon' || tool === 'ellipse' || tool === 'round-rect'

  return (
    <div
      className="w95-shell-app w95-paint-app"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault()
          handleUndo()
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault()
          handleRedo()
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault()
          handleSave()
        }
      }}
    >
      <Win95Menubar menus={menus} />

      <div className="w95-paint-main">
        {showToolbox ? (
          <div className="w95-paint-toolbox">
            <div className="w95-paint-tools">
              {TOOLS.map((item) => (
                <button
                  key={item}
                  type="button"
                  title={item}
                  aria-label={item}
                  className={`w95-paint-tool${tool === item ? ' w95-paint-tool--active' : ' w95-bevel-out'}`}
                  onClick={() => {
                    if (textDraft) commitTextDraft()
                    setTool(item)
                  }}
                >
                  <PaintToolGlyph tool={item} />
                </button>
              ))}
            </div>

            <div className="w95-paint-options w95-bevel-in">
              {isShapeTool ? (
                <div className="w95-paint-shape-modes">
                  {(['outline', 'both', 'fill'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={`w95-paint-mode-btn${shapeMode === mode ? ' w95-paint-mode-btn--active' : ''}`}
                      onClick={() => setShapeMode(mode)}
                      aria-label={mode}
                    >
                      <span
                        className={`w95-paint-mode-swatch w95-paint-mode-swatch--${mode}`}
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="w95-paint-sizes">
                  {STROKE_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`w95-paint-size-btn${strokeSize === sz ? ' w95-paint-size-btn--active' : ''}`}
                      onClick={() => setStrokeSize(sz)}
                      aria-label={`${sz}px`}
                    >
                      <span style={{ height: Math.min(6, sz) }} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        <div className="w95-paint-workspace w95-bevel-in">
          <div
            className="w95-paint-canvas-wrap"
            style={{ width: CANVAS_W * zoom, height: CANVAS_H * zoom }}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w95-paint-canvas"
              style={{ width: CANVAS_W * zoom, height: CANVAS_H * zoom }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={() => setCoords(null)}
              onContextMenu={(e) => e.preventDefault()}
            />
            <canvas
              ref={previewRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w95-paint-preview"
              style={{ width: CANVAS_W * zoom, height: CANVAS_H * zoom }}
              aria-hidden="true"
            />
            {textDraft ? (
              <input
                type="text"
                className="w95-paint-text-input"
                style={{
                  left: textDraft.x * zoom,
                  top: textDraft.y * zoom,
                  color: fgColor,
                }}
                value={textDraft.value}
                onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
                onKeyDown={(e) => {
                  e.stopPropagation()
                  if (e.key === 'Enter') commitTextDraft()
                  if (e.key === 'Escape') setTextDraft(null)
                }}
                onBlur={commitTextDraft}
                autoFocus
              />
            ) : null}
          </div>
        </div>
      </div>

      {showPalette ? (
        <div className="w95-paint-palette-bar">
          <button
            type="button"
            className="w95-paint-active-colors w95-bevel-in"
            title={t('paint.swapColors')}
            onClick={() => {
              const prevFg = fgColor
              setFgColor(bgColor)
              setBgColor(prevFg)
            }}
          >
            <span className="w95-paint-swatch-bg" style={{ background: bgColor }} />
            <span className="w95-paint-swatch-fg" style={{ background: fgColor }} />
          </button>

          <div className="w95-paint-swatches">
            {[...PAINT_PALETTE_TOP, ...PAINT_PALETTE_BOTTOM].map((hex) => (
              <button
                key={hex}
                type="button"
                className="w95-paint-swatch w95-bevel-in"
                style={{ background: hex }}
                aria-label={hex}
                onClick={() => setFgColor(hex)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  setBgColor(hex)
                }}
              />
            ))}
          </div>
        </div>
      ) : null}

      {showStatusBar ? (
        <div className="w95-statusbar">
          <div className="w95-statusbar__pane w95-tray">{t('paint.statusHelp')}</div>
          <div className="w95-statusbar__pane w95-statusbar__pane--fixed w95-tray">
            {coords ? `${coords.x}, ${coords.y}` : ''}
          </div>
          <div className="w95-statusbar__pane w95-statusbar__pane--fixed w95-tray">
            {`${CANVAS_W}x${CANVAS_H}`}
          </div>
        </div>
      ) : null}

      {showAbout ? (
        <Win95Alert
          title={t('app.paint.short')}
          message={t('paint.aboutMessage')}
          type="info"
          okLabel={t('common.ok')}
          onClose={() => setShowAbout(false)}
        />
      ) : null}

      <Win95FileDialog
        open={fileDialog === 'open'}
        mode="open"
        title={t('fileDialog.openTitle')}
        initialFolderId={FS_FOLDER_ID.MY_DOCUMENTS}
        filters={imageFilters}
        onCancel={() => setFileDialog(null)}
        onOpen={(nodeId) => {
          loadImageFromNode(nodeId)
          setFileDialog(null)
        }}
        onSave={() => {}}
      />

      <Win95FileDialog
        open={fileDialog === 'save-as'}
        mode="save"
        title={t('fileDialog.saveTitle')}
        initialFolderId={FS_FOLDER_ID.MY_DOCUMENTS}
        defaultFileName={locale === 'ko' ? '제목없음.png' : 'Untitled.png'}
        filters={imageFilters}
        onCancel={() => setFileDialog(null)}
        onOpen={() => {}}
        onSave={(folderId, name) => {
          const url = canvasToDataUrl()
          if (!url) {
            setFileDialog(null)
            return
          }
          const node = createFile({
            parentId: folderId,
            name,
            kind: 'image',
            content: url,
          })
          if (node) {
            setFileId(node.id)
            setTitle(`${node.name} - ${t('app.paint.short')}`)
          }
          setFileDialog(null)
        }}
      />
    </div>
  )
}
