import { useState } from 'react'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { Win95Radio } from '../../components/win95-radio'
import { formatLocalizedDate, formatLocalizedTime } from '../../i18n/format'
import { TRANSLATIONS } from '../../i18n/translations'
import type { Locale } from '../../i18n/types'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

const LANGUAGE_OPTIONS: { value: Locale; labelKey: 'regional.langEn' | 'regional.langKo' }[] = [
  { value: 'en', labelKey: 'regional.langEn' },
  { value: 'ko', labelKey: 'regional.langKo' },
]

export function RegionalSettingsApp({ close }: AppWindowProps) {
  const { locale, setLocale, t } = useI18n()
  const [draftLocale, setDraftLocale] = useState<Locale>(locale)
  const [sampleDate] = useState(() => new Date())

  const dirty = draftLocale !== locale
  const previewUi = TRANSLATIONS[draftLocale]['regional.previewUiValue']

  const applyChanges = () => {
    if (dirty) {
      setLocale(draftLocale)
    }
  }

  return (
    <Win95PropertySheet
      tabs={[{ id: 'general', label: t('regional.tabGeneral') }]}
      activeTab="general"
      onTabChange={() => {}}
      onOk={() => {
        applyChanges()
        close()
      }}
      onCancel={close}
      onApply={applyChanges}
      applyDisabled={!dirty}
    >
      <div className="w95-regional-header">
        <img src="/icons/regional.png" alt="" width={32} height={32} draggable={false} />
        <p className="w95-regional-intro">{t('regional.intro')}</p>
      </div>

      <fieldset className="w95-fieldset">
        <legend>{t('regional.languageLabel')}</legend>
        <div className="w95-radio-group" role="radiogroup" aria-label={t('regional.languageLabel')}>
          {LANGUAGE_OPTIONS.map((option) => (
            <Win95Radio
              key={option.value}
              name="w95-display-language"
              value={option.value}
              checked={draftLocale === option.value}
              onChange={() => setDraftLocale(option.value)}
            >
              {t(option.labelKey)}
            </Win95Radio>
          ))}
        </div>
      </fieldset>

      <fieldset className="w95-fieldset">
        <legend>{t('regional.previewGroup')}</legend>
        <div className="w95-preview-row">
          <span className="w95-preview-row__label">{t('regional.previewTime')}</span>
          <div className="w95-preview-row__value w95-bevel-in">
            {formatLocalizedTime(sampleDate, draftLocale)}
          </div>
        </div>
        <div className="w95-preview-row">
          <span className="w95-preview-row__label">{t('regional.previewDate')}</span>
          <div className="w95-preview-row__value w95-bevel-in">
            {formatLocalizedDate(sampleDate, draftLocale)}
          </div>
        </div>
        <div className="w95-preview-row">
          <span className="w95-preview-row__label">{t('regional.previewUi')}</span>
          <div className="w95-preview-row__value w95-bevel-in">{previewUi}</div>
        </div>
      </fieldset>
    </Win95PropertySheet>
  )
}
