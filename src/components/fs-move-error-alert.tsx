import { Win95Alert } from './win95-alert'
import { useI18n } from '../i18n/use-i18n'

type Props = {
  name: string
  onClose: () => void
}

export function FsMoveErrorAlert({ name, onClose }: Props) {
  const { t } = useI18n()
  return (
    <Win95Alert
      title={t('fs.moveErrorTitle')}
      message={t('fs.moveSameFolder', { name })}
      okLabel={t('common.ok')}
      onClose={onClose}
    />
  )
}
