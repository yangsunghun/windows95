import { useI18n } from '../../i18n/use-i18n'

export function HelpApp() {
  const { t } = useI18n()
  return <p style={{ margin: 0 }}>{t('help.placeholder')}</p>
}
