import { useI18n } from '../../i18n/use-i18n'

export function RecycleApp() {
  const { t } = useI18n()

  return (
    <div className="w95-shell-app">
      <div className="w95-menubar">
        <span className="w95-menubar__item">{t('menu.file')}</span>
        <span className="w95-menubar__item">{t('menu.edit')}</span>
        <span className="w95-menubar__item">{t('menu.view')}</span>
        <span className="w95-menubar__item">{t('menu.help')}</span>
      </div>
      <div className="w95-explorer-view w95-bevel-in" />
      <div className="w95-statusbar">
        <div className="w95-statusbar__pane w95-tray">{t('status.objects', { count: 0 })}</div>
        <div className="w95-statusbar__pane w95-tray">{t('status.bytes', { count: 0 })}</div>
      </div>
    </div>
  )
}
