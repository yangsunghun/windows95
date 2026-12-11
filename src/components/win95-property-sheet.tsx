import type { ReactNode, Ref } from 'react'
import { useI18n } from '../i18n/use-i18n'
import { Win95Button } from './win95-button'
import { Win95Tab, Win95TabBody, Win95Tabs } from './win95-tabs'

export type Win95PropertyTab<T extends string> = {
  id: T
  label: ReactNode
}

export type Win95PropertySheetProps<T extends string> = {
  tabs: readonly Win95PropertyTab<T>[]
  activeTab: T
  onTabChange: (tab: T) => void
  onOk: () => void
  onCancel: () => void
  onApply?: () => void
  applyDisabled?: boolean
  rootRef?: Ref<HTMLDivElement>
  className?: string
  sheetClassName?: string
  bodyClassName?: string
  actionsClassName?: string
  afterSheet?: ReactNode
  children: ReactNode
}

export function Win95PropertySheet<T extends string>({
  tabs,
  activeTab,
  onTabChange,
  onOk,
  onCancel,
  onApply,
  applyDisabled = false,
  rootRef,
  className,
  sheetClassName,
  bodyClassName,
  actionsClassName,
  afterSheet,
  children,
}: Win95PropertySheetProps<T>) {
  const { t } = useI18n()

  const rootClasses = ['w95-props-dialog', className ?? ''].filter(Boolean).join(' ')
  const sheetClasses = ['w95-prop-sheet', sheetClassName ?? ''].filter(Boolean).join(' ')
  const actionsClasses = ['w95-props-actions', actionsClassName ?? ''].filter(Boolean).join(' ')

  return (
    <div ref={rootRef} className={rootClasses}>
      <div className={sheetClasses}>
        <Win95Tabs value={activeTab} onChange={onTabChange}>
          {tabs.map((tab) => (
            <Win95Tab key={tab.id} value={tab.id}>
              {tab.label}
            </Win95Tab>
          ))}
        </Win95Tabs>

        <Win95TabBody className={bodyClassName}>{children}</Win95TabBody>
      </div>

      {afterSheet}

      <div className={actionsClasses}>
        <Win95Button className="w95-btn--default" onClick={onOk}>
          {t('common.ok')}
        </Win95Button>
        <Win95Button onClick={onCancel}>{t('common.cancel')}</Win95Button>
        {onApply ? (
          <Win95Button disabled={applyDisabled} onClick={onApply}>
            {t('common.apply')}
          </Win95Button>
        ) : null}
      </div>
    </div>
  )
}
