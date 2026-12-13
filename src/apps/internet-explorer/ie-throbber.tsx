/**
 * Authentic Microsoft Internet Explorer 4.01 menu-bar throbber:
 * renders the original 46-frame 22×22 filmstrip extracted from SHDOCVW.DLL (Bitmap #306)
 * centered inside the classic 38×22 pure-black menu-bar box.
 */
export function IeThrobber({ loading }: { loading: boolean }) {
  return (
    <div className="w95-ie-throbber" aria-hidden="true">
      <div className={`w95-ie-throbber__film${loading ? ' is-loading' : ''}`} />
    </div>
  )
}

export type IeToolbarIconName =
  | 'back'
  | 'forward'
  | 'stop'
  | 'refresh'
  | 'home'
  | 'search'
  | 'favorites'
  | 'history'
  | 'font'
  | 'print'

/** Exact 22×20 tile indices inside original SHDOCVW.DLL Bitmaps #265 (cold) & #266 (hot). */
const ICON_INDEX: Record<IeToolbarIconName, number> = {
  back: 0,
  forward: 1,
  stop: 2,
  refresh: 3,
  home: 4,
  search: 5,
  favorites: 6,
  print: 7,
  font: 8,
  history: 12,
}

/**
 * Authentic Microsoft IE 4.01 22×20 toolbar bitmap sprite (SHDOCVW.DLL #265 / #266):
 * displays cold monochrome bitmap at rest, hot color bitmap on hover,
 * and Win32 embossed disabled bitmap when disabled.
 */
export function ToolbarIcon({
  name,
  disabled = false,
}: {
  name: IeToolbarIconName
  disabled?: boolean
}) {
  const index = ICON_INDEX[name]
  return (
    <span
      className={`w95-ie-toolicon${disabled ? ' is-disabled' : ''}`}
      style={{ backgroundPosition: `${-index * 22}px 0px` }}
      aria-hidden="true"
    />
  )
}
