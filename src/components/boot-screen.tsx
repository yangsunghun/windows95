import { useEffect } from 'react'
import { useI18n } from '../i18n/use-i18n'

type Props = {
  onComplete: () => void
}

export function BootScreen({ onComplete }: Props) {
  const { t } = useI18n()

  useEffect(() => {
    const id = window.setTimeout(() => {
      onComplete()
    }, 2400)
    return () => window.clearTimeout(id)
  }, [onComplete])

  return (
    <div className="w95-boot-screen" role="status" aria-label={t('boot.starting')}>
      <img
        src="/images/win95-boot-sky.jpg"
        alt=""
        className="w95-boot-screen__sky"
        draggable={false}
        aria-hidden="true"
      />
      <img
        src="/images/win95-boot-ms.png"
        alt=""
        className="w95-boot-screen__ms"
        draggable={false}
        aria-hidden="true"
      />
      <div className="w95-boot-screen__center">
        <img
          src="/images/win95-boot-logo.png"
          alt="Microsoft Windows 95"
          className="w95-boot-screen__logo"
          draggable={false}
        />
      </div>
      <div className="w95-boot-screen__bar" aria-hidden="true" />
    </div>
  )
}
