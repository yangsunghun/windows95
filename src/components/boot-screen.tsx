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
      <div className="w95-boot-screen__stage">
        <img
          src="/images/win95-boot.png"
          alt="Microsoft Windows 95"
          className="w95-boot-screen__img"
          draggable={false}
        />
        <div className="w95-boot-screen__bar" aria-hidden="true" />
      </div>
    </div>
  )
}
