import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Checkbox } from '../../components/win95-checkbox'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95Select } from '../../components/win95-select'
import { Win95Slider } from '../../components/win95-slider'
import { Win95Tab, Win95TabBody, Win95Tabs } from '../../components/win95-tabs'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { RefreshRateSetting } from '../../theme/display-settings'

type AdvTabId = 'adapter' | 'monitor' | 'performance'

type Props = {
  open: boolean
  refreshRate: RefreshRateSetting
  hwAcceleration: number
  onCancel: () => void
  onSave: (patch: { refreshRate: RefreshRateSetting; hwAcceleration: number }) => void
}

const REFRESH_OPTIONS: readonly { value: RefreshRateSetting; labelKey: TranslationKey }[] = [
  { value: 'default', labelKey: 'display.adv.refreshDefault' },
  { value: 'optimal', labelKey: 'display.adv.refreshOptimal' },
  { value: '60', labelKey: 'display.adv.refresh60' },
  { value: '75', labelKey: 'display.adv.refresh75' },
  { value: '85', labelKey: 'display.adv.refresh85' },
]

const ACCEL_DESC_KEYS: readonly TranslationKey[] = [
  'display.adv.accelNoneDesc',
  'display.adv.accelBasicDesc',
  'display.adv.accelMostDesc',
  'display.adv.accelFullDesc',
]

export function AdvancedDisplayDialog({
  open,
  refreshRate,
  hwAcceleration,
  onCancel,
  onSave,
}: Props) {
  const { t } = useI18n()
  const [tab, setTab] = useState<AdvTabId>('adapter')
  const [draftRate, setDraftRate] = useState<RefreshRateSetting>(refreshRate)
  const [draftAccel, setDraftAccel] = useState<number>(hwAcceleration)
  const [energyStar, setEnergyStar] = useState(true)
  const [autoDetect, setAutoDetect] = useState(true)

  return (
    <Win95Dialog
      open={open}
      title={t('display.adv.title')}
      dialogClassName="w95-adv-display-dialog"
      bodyClassName="w95-adv-display-body"
      onClose={onCancel}
    >
      <div>
        <Win95Tabs value={tab} onChange={setTab}>
          <Win95Tab value="adapter">{t('display.adv.tabAdapter')}</Win95Tab>
          <Win95Tab value="monitor">{t('display.adv.tabMonitor')}</Win95Tab>
          <Win95Tab value="performance">{t('display.adv.tabPerformance')}</Win95Tab>
        </Win95Tabs>
        <Win95TabBody className="w95-adv-display-panel">
        {tab === 'adapter' && (
          <div className="w95-adv-section">
            <fieldset className="w95-fieldset">
              <legend>{t('display.adv.adapterInfo')}</legend>
              <dl className="w95-adv-dl">
                <dt>{t('display.adv.manufacturer')}</dt>
                <dd>S3 Incorporated</dd>
                <dt>{t('display.adv.chipType')}</dt>
                <dd>S3 Trio64V+ PCI (765)</dd>
                <dt>{t('display.adv.memory')}</dt>
                <dd>2 MB</dd>
                <dt>{t('display.adv.version')}</dt>
                <dd>4.0</dd>
              </dl>
            </fieldset>

            <fieldset className="w95-fieldset">
              <legend>{t('display.adv.refreshRate')}</legend>
              <Win95Select
                aria-label={t('display.adv.refreshRate')}
                width="100%"
                value={draftRate}
                options={REFRESH_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: t(opt.labelKey),
                }))}
                onChange={setDraftRate}
              />
            </fieldset>
          </div>
        )}

        {tab === 'monitor' && (
          <div className="w95-adv-section">
            <fieldset className="w95-fieldset">
              <legend>{t('display.adv.monitorType')}</legend>
              <p className="w95-adv-text">Super VGA 1024x768 (Plug and Play)</p>
            </fieldset>

            <fieldset className="w95-fieldset">
              <legend>{t('display.adv.options')}</legend>
              <div className="w95-adv-checks">
                <Win95Checkbox checked={energyStar} onChange={setEnergyStar}>
                  {t('display.adv.energyStar')}
                </Win95Checkbox>
                <Win95Checkbox checked={autoDetect} onChange={setAutoDetect}>
                  {t('display.adv.autoDetect')}
                </Win95Checkbox>
              </div>
            </fieldset>
          </div>
        )}

        {tab === 'performance' && (
          <div className="w95-adv-section">
            <fieldset className="w95-fieldset">
              <legend>{t('display.adv.hwAccelLegend')}</legend>
              <p className="w95-adv-text">{t('display.adv.hwAccelPrompt')}</p>
              <div className="w95-adv-accel-slider">
                <span>{t('display.adv.accelNone')}</span>
                <Win95Slider
                  min={0}
                  max={3}
                  step={1}
                  value={draftAccel}
                  aria-label={t('display.adv.hwAccelLegend')}
                  onChange={setDraftAccel}
                />
                <span>{t('display.adv.accelFull')}</span>
              </div>
              <p className="w95-adv-accel-desc">{t(ACCEL_DESC_KEYS[draftAccel] ?? ACCEL_DESC_KEYS[3])}</p>
            </fieldset>
          </div>
        )}
        </Win95TabBody>
      </div>

      <div className="w95-adv-display-actions">
        <Win95Button
          onClick={() => onSave({ refreshRate: draftRate, hwAcceleration: draftAccel })}
        >
          {t('common.ok')}
        </Win95Button>
        <Win95Button onClick={onCancel}>{t('common.cancel')}</Win95Button>
      </div>
    </Win95Dialog>
  )
}
