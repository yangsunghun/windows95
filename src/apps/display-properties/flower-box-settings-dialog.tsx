import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Checkbox } from '../../components/win95-checkbox'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95Radio } from '../../components/win95-radio'
import { Win95Select } from '../../components/win95-select'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type {
  FlowerBoxColoring,
  FlowerBoxSettings,
  FlowerBoxShape,
} from '../../lib/flower-box-webgl'

type Props = {
  open: boolean
  initial: FlowerBoxSettings
  onCancel: () => void
  onSave: (next: FlowerBoxSettings) => void
}

const SHAPE_OPTIONS: readonly [FlowerBoxShape, TranslationKey][] = [
  ['cube', 'display.flowerBox.shape.cube'],
  ['tetrahedron', 'display.flowerBox.shape.tetrahedron'],
  ['pyramids', 'display.flowerBox.shape.pyramids'],
  ['cylinder', 'display.flowerBox.shape.cylinder'],
  ['spring', 'display.flowerBox.shape.spring'],
  ['cycle', 'display.flowerBox.shape.cycle'],
]

const COLORING_OPTIONS: readonly [FlowerBoxColoring, TranslationKey][] = [
  ['per-side', 'display.flowerBox.color.perSide'],
  ['checkerboard', 'display.flowerBox.color.checkerboard'],
  ['solid-cycle', 'display.flowerBox.color.solidCycle'],
]

export function FlowerBoxSettingsDialog({ open, initial, onCancel, onSave }: Props) {
  const { t } = useI18n()
  const [draft, setDraft] = useState<FlowerBoxSettings>(() => ({ ...initial }))

  return (
    <Win95Dialog
      open={open}
      title={t('display.flowerBox.title')}
      titleId="w95-flowerbox-setup-title"
      onClose={onCancel}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 256 }}>
        <fieldset className="w95-fieldset">
          <legend>{t('display.flowerBox.geometry')}</legend>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label htmlFor="w95-fb-shape" style={{ whiteSpace: 'nowrap' }}>
              {t('display.flowerBox.shapeLabel')}
            </label>
            <Win95Select
              id="w95-fb-shape"
              aria-label={t('display.flowerBox.shapeLabel')}
              width="100%"
              value={draft.shape}
              options={SHAPE_OPTIONS.map(([value, key]) => ({
                value,
                label: t(key),
              }))}
              onChange={(shape) => setDraft((prev) => ({ ...prev, shape }))}
            />
          </div>
        </fieldset>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <fieldset className="w95-fieldset">
            <legend>{t('display.flowerBox.coloring')}</legend>
            <div className="w95-radio-group">
              {COLORING_OPTIONS.map(([value, key]) => (
                <Win95Radio
                  key={value}
                  name="w95-fb-coloring"
                  checked={draft.coloring === value}
                  onChange={() => setDraft((prev) => ({ ...prev, coloring: value }))}
                >
                  {t(key)}
                </Win95Radio>
              ))}
            </div>
          </fieldset>

          <fieldset className="w95-fieldset">
            <legend>{t('display.flowerBox.options')}</legend>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Win95Checkbox
                checked={draft.spin}
                onChange={(spin) => setDraft((prev) => ({ ...prev, spin }))}
              >
                {t('display.flowerBox.spin')}
              </Win95Checkbox>
              <Win95Checkbox
                checked={draft.bloom}
                onChange={(bloom) => setDraft((prev) => ({ ...prev, bloom }))}
              >
                {t('display.flowerBox.bloom')}
              </Win95Checkbox>
            </div>
          </fieldset>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 2 }}>
          <Win95Button className="w95-btn--default" onClick={() => onSave(draft)}>
            {t('common.ok')}
          </Win95Button>
          <Win95Button onClick={onCancel}>{t('common.cancel')}</Win95Button>
        </div>
      </div>
    </Win95Dialog>
  )
}
