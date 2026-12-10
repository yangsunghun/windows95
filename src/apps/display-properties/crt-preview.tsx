import { useI18n } from '../../i18n/use-i18n'
import { getWorkspaceBackgroundStyle, type DisplaySettings } from '../../theme/display-settings'

type Props = {
  settings: DisplaySettings
}

export function CrtPreview({ settings }: Props) {
  const { t } = useI18n()
  const screenStyle = getWorkspaceBackgroundStyle(settings)

  return (
    <figure className="w95-crt-preview" aria-hidden>
      <div className="w95-crt-preview__bezel">
        <div className="w95-crt-preview__screen" style={screenStyle}>
          <ul className="w95-crt-preview__icons">
            <li>
              <span className="w95-crt-preview__icon w95-crt-preview__icon--computer" />
              <span className="w95-crt-preview__label">{t('app.computer.title')}</span>
            </li>
            <li>
              <span className="w95-crt-preview__icon w95-crt-preview__icon--recycle" />
              <span className="w95-crt-preview__label">{t('app.recycle.title')}</span>
            </li>
          </ul>
        </div>
      </div>
    </figure>
  )
}