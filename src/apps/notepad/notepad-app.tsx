import { useI18n } from '../../i18n/use-i18n'

export function NotepadApp() {
  const { t } = useI18n()

  return (
    <div className="w95-shell-app">
      <div className="w95-menubar">
        <span className="w95-menubar__item">{t('menu.file')}</span>
        <span className="w95-menubar__item">{t('menu.edit')}</span>
        <span className="w95-menubar__item">{t('menu.search')}</span>
        <span className="w95-menubar__item">{t('menu.help')}</span>
      </div>
      <div className="w95-notepad-wrap w95-bevel-in">
        <textarea
          className="w95-notepad"
          defaultValue={t('notepad.defaultText')}
          spellCheck={false}
        />
      </div>
    </div>
  )
}
