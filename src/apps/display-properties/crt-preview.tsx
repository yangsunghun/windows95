import { getWorkspaceBackgroundStyle, type DisplaySettings } from '../../theme/display-settings'

type Props = {
  settings: DisplaySettings
  /** Settings tab shows the canned desktop scene baked into the `deskcp16.dll` bitmap. */
  variant?: 'desktop' | 'settings'
}

/** Screen rect inside `/display/monitor.png` (Win95 desk.cpl MON_X/MON_Y/MON_DX/MON_DY). */
const SCREEN = { x: 16, y: 17, w: 152, h: 112 } as const
/** Wallpapers are previewed at this fraction of a desktop, so the scaled surface fills the screen rect. */
const WALLPAPER_SCALE = 0.25

export function CrtPreview({ settings, variant = 'desktop' }: Props) {
  const hasWallpaper = Boolean(settings.customWallpaperUrl) || settings.wallpaper !== 'none'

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
      {variant === 'desktop' && (
        <div
          className="w95-crt-preview__screen"
          style={{
            left: SCREEN.x,
            top: SCREEN.y,
            width: SCREEN.w,
            height: SCREEN.h,
            ...getWorkspaceBackgroundStyle({ ...settings, wallpaper: 'none', customWallpaperUrl: undefined }),
          }}
        >
          {hasWallpaper && (
            <div
              className="w95-crt-preview__wallpaper"
              style={{
                width: SCREEN.w / WALLPAPER_SCALE,
                height: SCREEN.h / WALLPAPER_SCALE,
                transform: `scale(${WALLPAPER_SCALE})`,
                ...getWorkspaceBackgroundStyle({ ...settings, pattern: 'none', customPatternRows: undefined }),
                backgroundColor: 'transparent',
              }}
            />
          )}
        </div>
      )}
    </figure>
  )
}
