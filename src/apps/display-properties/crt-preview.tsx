import { useEffect, useRef } from 'react'
import { runScreensaverCanvas } from '../../lib/screensaver-engine'
import { getWorkspaceBackgroundStyle, type DisplaySettings } from '../../theme/display-settings'

type Props = {
  settings: DisplaySettings
  /** Settings tab shows the canned desktop scene baked into the `deskcp16.dll` bitmap. */
  variant?: 'desktop' | 'screensaver' | 'settings'
  /** Pause live screensaver canvas animation when the tab is hidden. */
  active?: boolean
  /** Bump to restart live screensaver preview after sub-dialog settings change. */
  saverRevision?: number
}

/** Screen rect inside `/display/monitor.png` (Win95 desk.cpl MON_X/MON_Y/MON_DX/MON_DY). */
const SCREEN = { x: 16, y: 17, w: 152, h: 112 } as const
/** Wallpapers are previewed at this fraction of a desktop, so the scaled surface fills the screen rect. */
const WALLPAPER_SCALE = 0.25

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
