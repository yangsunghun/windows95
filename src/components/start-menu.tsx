import { getAppsByStartGroup, type AppId } from '../apps/registry'
import { useI18n } from '../i18n/use-i18n'

type Props = {
  open: boolean
  onOpenApp: (id: AppId) => void
  onShutDown: () => void
}

function SubmenuArrow() {
  return (
    <svg
      className="w95-start-menu__arrow"
      width="4"
      height="7"
      viewBox="0 0 4 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h1v7H0V0zm1 1h1v5H1V1zm1 1h1v3H2V2zm1 1h1v1H3V3z"
      />
    </svg>
  )
}

function MnemonicText({ text, underlineIndex }: { text: string; underlineIndex?: number }) {
  if (underlineIndex === undefined || underlineIndex < 0 || underlineIndex >= text.length) {
    return <span>{text}</span>
  }
  return (
    <span>
      {text.slice(0, underlineIndex)}
      <u>{text[underlineIndex]}</u>
      {text.slice(underlineIndex + 1)}
    </span>
  )
}

export function StartMenu({ open, onOpenApp, onShutDown }: Props) {
  const { locale, t } = useI18n()

  if (!open) return null

  const programApps = getAppsByStartGroup('programs')
  const accessoryApps = getAppsByStartGroup('accessories')
  const gameApps = getAppsByStartGroup('games')
  const settingApps = getAppsByStartGroup('settings')
  const findApps = getAppsByStartGroup('find')
  const isEn = locale === 'en'

  return (
    <nav className="w95-start-menu w95-window-frame" aria-label="Start menu">
      <div className="w95-start-menu__banner" aria-hidden="true">
        <span className="w95-start-menu__brand">
          <strong>Windows</strong>
          <span>95</span>
        </span>
      </div>

      <ul className="w95-start-menu__list">
        {/* Programs */}
        <li className="w95-start-menu__entry">
          <button type="button" className="w95-start-menu__item" aria-haspopup="menu">
            <img src="/icons/folder-programs.png" alt="" width={32} height={32} draggable={false} />
            <MnemonicText text={t('start.programs')} underlineIndex={isEn ? 0 : undefined} />
            <SubmenuArrow />
          </button>
          <ul className="w95-start-submenu w95-window-frame" role="menu">
            <li className="w95-start-menu__entry">
              <button
                type="button"
                className="w95-start-menu__item w95-start-menu__item--sub"
                aria-haspopup="menu"
              >
                <img
                  src="/icons/folder-programs-small.png"
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                />
                <span>{t('start.accessories')}</span>
                <SubmenuArrow />
              </button>
              <ul className="w95-start-submenu w95-window-frame" role="menu">
                {accessoryApps.map((app) => (
                  <li key={app.id} className="w95-start-menu__entry">
                    <button
                      type="button"
                      className="w95-start-menu__item w95-start-menu__item--sub"
                      onClick={() => onOpenApp(app.id)}
                    >
                      <img
                        src={app.smallIconSrc ?? app.iconSrc}
                        alt=""
                        width={16}
                        height={16}
                        draggable={false}
                      />
                      <span>{t(app.startMenuLabelKey ?? app.titleKey)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>

            <li className="w95-start-menu__entry">
              <button
                type="button"
                className="w95-start-menu__item w95-start-menu__item--sub"
                aria-haspopup="menu"
              >
                <img
                  src="/icons/folder-programs-small.png"
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                />
                <span>{t('start.games')}</span>
                <SubmenuArrow />
              </button>
              <ul className="w95-start-submenu w95-window-frame" role="menu">
                {gameApps.map((app) => (
                  <li key={app.id} className="w95-start-menu__entry">
                    <button
                      type="button"
                      className="w95-start-menu__item w95-start-menu__item--sub"
                      onClick={() => onOpenApp(app.id)}
                    >
                      <img
                        src={app.smallIconSrc ?? app.iconSrc}
                        alt=""
                        width={16}
                        height={16}
                        draggable={false}
                      />
                      <span>{t(app.startMenuLabelKey ?? app.titleKey)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>

            <li className="w95-start-menu__entry">
              <button
                type="button"
                className="w95-start-menu__item w95-start-menu__item--sub"
                aria-haspopup="menu"
              >
                <img
                  src="/icons/folder-programs-small.png"
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                />
                <span>{t('start.startup')}</span>
                <SubmenuArrow />
              </button>
              <ul className="w95-start-submenu w95-window-frame" role="menu">
                <li className="w95-start-menu__empty">{t('start.empty')}</li>
              </ul>
            </li>

            {programApps.map((app) => (
              <li key={app.id} className="w95-start-menu__entry">
                <button
                  type="button"
                  className="w95-start-menu__item w95-start-menu__item--sub"
                  onClick={() => onOpenApp(app.id)}
                >
                  <img
                    src={app.smallIconSrc ?? app.iconSrc}
                    alt=""
                    width={16}
                    height={16}
                    draggable={false}
                  />
                  <span>{t(app.startMenuLabelKey ?? app.titleKey)}</span>
                </button>
              </li>
            ))}
          </ul>
        </li>

        {/* Documents */}
        <li className="w95-start-menu__entry">
          <button type="button" className="w95-start-menu__item" aria-haspopup="menu">
            <img
              src="/icons/folder-documents.png"
              alt=""
              width={32}
              height={32}
              draggable={false}
            />
            <MnemonicText text={t('start.documents')} underlineIndex={isEn ? 0 : undefined} />
            <SubmenuArrow />
          </button>
          <ul className="w95-start-submenu w95-window-frame" role="menu">
            <li className="w95-start-menu__empty">{t('start.empty')}</li>
          </ul>
        </li>

        {/* Settings */}
        <li className="w95-start-menu__entry">
          <button type="button" className="w95-start-menu__item" aria-haspopup="menu">
            <img src="/icons/settings.png" alt="" width={32} height={32} draggable={false} />
            <MnemonicText text={t('start.settings')} underlineIndex={isEn ? 0 : undefined} />
            <SubmenuArrow />
          </button>
          <ul className="w95-start-submenu w95-window-frame" role="menu">
            {settingApps.map((app) => (
              <li key={app.id} className="w95-start-menu__entry">
                <button
                  type="button"
                  className="w95-start-menu__item w95-start-menu__item--sub"
                  onClick={() => onOpenApp(app.id)}
                >
                  <img
                    src={app.smallIconSrc ?? app.iconSrc}
                    alt=""
                    width={16}
                    height={16}
                    draggable={false}
                  />
                  <span>{t(app.startMenuLabelKey ?? app.titleKey)}</span>
                </button>
              </li>
            ))}
            <li className="w95-start-menu__entry">
              <button
                type="button"
                className="w95-start-menu__item w95-start-menu__item--sub"
                disabled
              >
                <img
                  src="/icons/folder-printers-small.png"
                  alt=""
                  width={16}
                  height={16}
                  draggable={false}
                />
                <span>{t('start.printers')}</span>
              </button>
            </li>
            <li className="w95-start-menu__entry">
              <button
                type="button"
                className="w95-start-menu__item w95-start-menu__item--sub"
                disabled
              >
                <img src="/icons/taskbar.png" alt="" width={16} height={16} draggable={false} />
                <span>{t('start.taskbar')}</span>
              </button>
            </li>
          </ul>
        </li>

        {/* Find */}
        <li className="w95-start-menu__entry">
          <button type="button" className="w95-start-menu__item" aria-haspopup="menu">
            <img src="/icons/find.png" alt="" width={32} height={32} draggable={false} />
            <MnemonicText text={t('start.find')} underlineIndex={isEn ? 0 : undefined} />
            <SubmenuArrow />
          </button>
          <ul className="w95-start-submenu w95-window-frame" role="menu">
            {findApps.map((app) => (
              <li key={app.id} className="w95-start-menu__entry">
                <button
                  type="button"
                  className="w95-start-menu__item w95-start-menu__item--sub"
                  onClick={() => onOpenApp(app.id)}
                >
                  <img
                    src={app.smallIconSrc ?? app.iconSrc}
                    alt=""
                    width={16}
                    height={16}
                    draggable={false}
                  />
                  <span>{t(app.startMenuLabelKey ?? app.titleKey)}</span>
                </button>
              </li>
            ))}
          </ul>
        </li>

        {/* Help */}
        <li className="w95-start-menu__entry">
          <button
            type="button"
            className="w95-start-menu__item"
            onClick={() => onOpenApp('help')}
          >
            <img src="/icons/help.png" alt="" width={32} height={32} draggable={false} />
            <MnemonicText text={t('start.help')} underlineIndex={isEn ? 0 : undefined} />
          </button>
        </li>

        {/* Run... */}
        <li className="w95-start-menu__entry">
          <button
            type="button"
            className="w95-start-menu__item"
            onClick={() => onOpenApp('run')}
          >
            <img src="/icons/run.png" alt="" width={32} height={32} draggable={false} />
            <MnemonicText text={t('start.run')} underlineIndex={isEn ? 0 : undefined} />
          </button>
        </li>

        <li className="w95-start-menu__divider" aria-hidden="true" />

        {/* Shut Down... */}
        <li className="w95-start-menu__entry">
          <button type="button" className="w95-start-menu__item" onClick={onShutDown}>
            <img src="/icons/shut-down.png" alt="" width={32} height={32} draggable={false} />
            <MnemonicText text={t('shell.shutDownMenu')} underlineIndex={isEn ? 2 : undefined} />
          </button>
        </li>
      </ul>
    </nav>
  )
}
