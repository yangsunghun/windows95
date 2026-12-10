import type { CSSProperties } from 'react'
import { getWorkspaceBackgroundStyle, type DisplaySettings } from '../../theme/display-settings'

type Props = {
  settings: DisplaySettings
}

export function CrtPreview({ settings }: Props) {
  const screenStyle = getWorkspaceBackgroundStyle(settings)

  const chromeStyle: CSSProperties = {
    background: 'var(--w95-face)',
    color: 'var(--w95-dark)',
  }

  return (
    <figure className="w95-crt-preview" aria-hidden>
      <div className="w95-crt-preview__bezel">
        <div className="w95-crt-preview__screen" style={screenStyle}>
          <div className="w95-crt-preview__window" style={chromeStyle}>
            <div
              className="w95-crt-preview__title"
              style={{ background: 'var(--w95-title)', color: 'var(--w95-title-text)' }}
            >
              Program Manager
            </div>
            <div className="w95-crt-preview__client" style={chromeStyle}>
              <span className="w95-crt-preview__icon" />
              My Computer
            </div>
          </div>
        </div>
      </div>
    </figure>
  )
}