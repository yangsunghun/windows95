import { useEffect, useRef } from 'react'
import { runScreensaverCanvas } from '../../lib/screensaver-engine'
import { getWorkspaceBackgroundStyle, type DisplaySettings } from '../../theme/display-settings'

type Props = {
  settings: DisplaySettings
  /** Settings tab shows the genuine `deskcp16.dll` desktop scene baked into `/display/monitor.png`. */
  variant?: 'desktop' | 'screensaver' | 'settings'
  /** Pause live screensaver canvas animation when the tab is hidden. */
  active?: boolean
  /** Bump to restart live screensaver preview after sub-dialog settings change. */
  saverRevision?: number
}

/** Screen rect inside `/display/monitor.png` (Win95 desk.cpl MON_X/MON_Y/MON_DX/MON_DY). */
const SCREEN = { x: 16, y: 17, w: 152, h: 112 } as const
const TASKBAR_H = 10
const DESKTOP_H = SCREEN.h - TASKBAR_H
/** Wallpapers are previewed at this fraction of a desktop, so the scaled surface fills the screen rect. */
const WALLPAPER_SCALE = 0.25

function resolutionScaleFor(width: number): number {
  if (width <= 640) return 1.24
  if (width <= 800) return 1
  if (width <= 1024) return 0.84
  return 0.7
}

function ScaledMonitorBitmap({ width }: { width: number }) {
  const scale = resolutionScaleFor(width)
  // At 800x600 (1:1), show the raw baked `/display/monitor.png` bitmap untouched.
  if (scale === 1) return null

  const scaledTaskbarH = Math.max(7, Math.round(TASKBAR_H * Math.min(1.1, Math.max(0.75, scale))))

  return (
    <div
      className="w95-crt-preview__screen"
      style={{
        left: SCREEN.x,
        top: SCREEN.y,
        width: SCREEN.w,
        height: SCREEN.h,
        backgroundColor: '#008080',
      }}
    >
      {/* Scaled desktop + icons + Control Panel window sliced directly from `/display/monitor.png` */}
      <div
        className="w95-crt-settings-bmp__desktop"
        style={{
          width: SCREEN.w,
          height: DESKTOP_H,
          backgroundImage: 'url(/display/monitor.png)',
          backgroundPosition: `-${SCREEN.x}px -${SCREEN.y}px`,
          backgroundSize: '184px 170px',
          transform: `scale(${scale})`,
          transformOrigin: '0 0',
        }}
      />
      {/* Genuine taskbar strip sliced from `/display/monitor.png` pinned to bottom */}
      <div
        className="w95-crt-settings-bmp__taskbar"
        style={{
          height: scaledTaskbarH,
          backgroundColor: '#c0c0c0',
          backgroundImage: 'url(/display/monitor.png)',
          backgroundPosition: `-${SCREEN.x}px -${SCREEN.y + DESKTOP_H}px`,
          backgroundSize: '184px 170px',
        }}
      />
    </div>
  )
}

export function CrtPreview({
  settings,
  variant = 'desktop',
  active = true,
  saverRevision = 0,
}: Props) {
  const hasWallpaper = Boolean(settings.customWallpaperUrl) || settings.wallpaper !== 'none'
  const saverCanvasRef = useRef<HTMLCanvasElement>(null)
  const showLiveSaver = variant === 'screensaver' && settings.screensaver !== 'none'

  useEffect(() => {
    if (!showLiveSaver || !active || settings.screensaver === 'none') return
    const canvas = saverCanvasRef.current
    if (!canvas) return
    return runScreensaverCanvas(canvas, settings.screensaver, { isMini: true })
  }, [active, saverRevision, settings.screensaver, showLiveSaver])

  return (
    <figure className="w95-crt-preview" aria-hidden>
      <img
        className="w95-crt-preview__monitor"
        src="/display/monitor.png"
        width={184}
        height={170}
        alt=""
        draggable={false}
      />
      {variant === 'settings' && <ScaledMonitorBitmap width={settings.desktopWidth} />}
      {(variant === 'desktop' || (variant === 'screensaver' && !showLiveSaver)) && (
        <div
          className="w95-crt-preview__screen"
          style={{
            left: SCREEN.x,
            top: SCREEN.y,
            width: SCREEN.w,
            height: SCREEN.h,
            ...getWorkspaceBackgroundStyle({
              ...settings,
              wallpaper: 'none',
              customWallpaperUrl: undefined,
            }),
          }}
        >
          {hasWallpaper && (
            <div
              className="w95-crt-preview__wallpaper"
              style={{
                width: SCREEN.w / WALLPAPER_SCALE,
                height: SCREEN.h / WALLPAPER_SCALE,
                transform: `scale(${WALLPAPER_SCALE})`,
                ...getWorkspaceBackgroundStyle({
                  ...settings,
                  pattern: 'none',
                  customPatternRows: undefined,
                }),
                backgroundColor: 'transparent',
              }}
            />
          )}
        </div>
      )}
      {showLiveSaver && (
        <div
          className="w95-crt-preview__screen"
          style={{
            left: SCREEN.x,
            top: SCREEN.y,
            width: SCREEN.w,
            height: SCREEN.h,
            backgroundColor: '#000000',
          }}
        >
          <canvas
            key={settings.screensaver}
            ref={saverCanvasRef}
            width={SCREEN.w}
            height={SCREEN.h}
            style={{ display: 'block', width: SCREEN.w, height: SCREEN.h }}
          />
        </div>
      )}
    </figure>
  )
}
