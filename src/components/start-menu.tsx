import type { AppId } from '../apps/registry'
import type { AppModule } from '../apps/types'
import { useI18n } from '../i18n/use-i18n'

type Props = {
  open: boolean
  apps: readonly AppModule<AppId>[]
  onOpenApp: (id: AppId) => void
  onShutDown: () => void
}

export function StartMenu({ open, apps, onOpenApp, onShutDown }: Props) {
  const { t } = useI18n()

  if (!open) return null

  return (
    <nav className="w95-start-menu w95-window-frame" aria-label="Start menu">
      <div className="w95-start-menu__banner" aria-hidden="true">
        <span className="w95-start-menu__brand">
          <strong>Windows</strong>
          <span>95</span>
        </span>
      </div>
      <ul className="w95-start-menu__list">
        {apps.map((app) => (
          <li key={app.id}>
            <button
              type="button"
              className="w95-start-menu__item"
              onClick={() => onOpenApp(app.id)}
            >
              <img src={app.iconSrc} alt="" width={32} height={32} draggable={false} />
              <span>{t(app.startMenuLabelKey ?? app.titleKey)}</span>
            </button>
          </li>
        ))}
        <li className="w95-start-menu__divider" aria-hidden="true" />
        <li>
          <button type="button" className="w95-start-menu__item" onClick={onShutDown}>
            <img src="/icons/shut-down.png" alt="" width={32} height={32} draggable={false} />
            <span>{t('shell.shutDownMenu')}</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}
