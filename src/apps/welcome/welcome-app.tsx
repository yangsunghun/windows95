import { Win95Button } from '../../components/win95-button'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

export function WelcomeApp({ close }: AppWindowProps) {
  const { t } = useI18n()

  return (
    <div className="w95-welcome">
      <div className="w95-welcome__main">
        <p className="w95-welcome__heading">
          {t('welcome.heading')} <strong>Windows 95</strong>
        </p>
        <div className="w95-welcome__tip w95-bevel-in">
          <p className="w95-welcome__tip-title">{t('welcome.tipTitle')}</p>
          <p style={{ margin: '0 0 8px' }}>{t('welcome.body1')}</p>
          <p style={{ margin: 0 }}>{t('welcome.body2')}</p>
        </div>
      </div>
      <div className="w95-divider" />
      <div className="w95-welcome__actions">
        <Win95Button className="w95-btn--default" onClick={close}>
          {t('common.close')}
        </Win95Button>
      </div>
    </div>
  )
}
