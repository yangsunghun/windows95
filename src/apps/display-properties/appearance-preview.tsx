import type { ColorSchemeId } from '../../theme/display-settings'
import { COLOR_SCHEMES } from '../../theme/display-settings'

type Props = {
  scheme: ColorSchemeId
}

export function AppearancePreview({ scheme }: Props) {
  const tokens = COLOR_SCHEMES[scheme]

  return (
    <div className="w95-appearance-preview w95-window-frame" aria-hidden>
      <div
        className="w95-appearance-preview__title w95-bevel-out"
        style={{ background: tokens.title, color: tokens.titleText }}
      >
        Program Manager
      </div>
      <button
        type="button"
        className="w95-appearance-preview__menu w95-bevel-out"
        style={{ background: tokens.face, color: tokens.dark }}
      >
        File
      </button>
      <div
        className="w95-appearance-preview__client"
        style={{ background: tokens.face, color: tokens.dark }}
      >
        <div className="w95-appearance-preview__window w95-bevel-out">
          <div
            className="w95-appearance-preview__window-title"
            style={{ background: tokens.title, color: tokens.titleText }}
          >
            Window
          </div>
          <p className="w95-appearance-preview__text">Window Text</p>
        </div>
        <div
          className="w95-appearance-preview__desktop-swatch"
          style={{ background: tokens.desktop }}
          title="Desktop"
        />
      </div>
    </div>
  )
}