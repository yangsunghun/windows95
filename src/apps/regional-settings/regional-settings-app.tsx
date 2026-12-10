import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Tab, Win95TabBody, Win95Tabs } from '../../components/win95-tabs'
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
    <div className="w95-props-dialog">
      <div className="w95-prop-sheet">
        <Win95Tabs value="general" onChange={() => {}}>
          <Win95Tab value="general">{t('regional.tabGeneral')}</Win95Tab>
        </Win95Tabs>

        <Win95TabBody>
        <div className="w95-regional-header">
          <img src="/icons/regional.png" alt="" width={32} height={32} draggable={false} />
          <p className="w95-regional-intro">{t('regional.intro')}</p>
        </div>

        <fieldset className="w95-fieldset">
          <legend>{t('regional.languageLabel')}</legend>
          <div className="w95-radio-group" role="radiogroup" aria-label={t('regional.languageLabel')}>
            {LANGUAGE_OPTIONS.map((option) => (
              <label key={option.value} className="w95-radio">
                <input
                  type="radio"
                  name="w95-display-language"
                  value={option.value}
                  checked={draftLocale === option.value}
                  onChange={() => setDraftLocale(option.value)}
                />
                <span>{t(option.labelKey)}</span>
              </label>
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
        </Win95TabBody>
      </div>

      <div className="w95-props-actions">
        <Win95Button
          className="w95-btn--default"
          onClick={() => {
            applyChanges()
            close()
          }}
        >
          {t('common.ok')}
        </Win95Button>
        <Win95Button onClick={close}>{t('common.cancel')}</Win95Button>
        <Win95Button disabled={!dirty} onClick={applyChanges}>
          {t('common.apply')}
        </Win95Button>
      </div>
    </div>
  )
}
