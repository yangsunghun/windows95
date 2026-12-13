import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Checkbox } from '../../components/win95-checkbox'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95Select } from '../../components/win95-select'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { MazeSettings, MazeWallStyle } from '../../lib/maze-3d-webgl'

type Props = {
  open: boolean
  initial: MazeSettings
  onCancel: () => void
  onSave: (next: MazeSettings) => void
}

const WALL_STYLE_OPTIONS: readonly [MazeWallStyle, TranslationKey][] = [
  ['brick', 'display.maze.wall.brick'],
  ['wood', 'display.maze.wall.wood'],
  ['tile', 'display.maze.wall.tile'],
]

export function MazeSettingsDialog({ open, initial, onCancel, onSave }: Props) {
  const { t } = useI18n()
  const [draft, setDraft] = useState<MazeSettings>(() => ({ ...initial }))

  return (
    <Win95Dialog
      open={open}
      title={t('display.maze.title')}
      titleId="w95-maze-setup-title"
      onClose={onCancel}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 256 }}>
        <fieldset className="w95-fieldset">
          <legend>{t('display.maze.textures')}</legend>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label htmlFor="w95-maze-wall-style" style={{ whiteSpace: 'nowrap' }}>
              {t('display.maze.wallStyleLabel')}
            </label>
            <Win95Select
              id="w95-maze-wall-style"
              aria-label={t('display.maze.wallStyleLabel')}
              width="100%"
              value={draft.wallStyle}
              options={WALL_STYLE_OPTIONS.map(([value, key]) => ({
                value,
                label: t(key),
              }))}
              onChange={(wallStyle) => setDraft((prev) => ({ ...prev, wallStyle }))}
            />
          </div>
        </fieldset>

        <fieldset className="w95-fieldset">
          <legend>{t('display.maze.options')}</legend>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Win95Checkbox
              checked={draft.showMap}
              onChange={(showMap) => setDraft((prev) => ({ ...prev, showMap }))}
            >
              {t('display.maze.showMap')}
            </Win95Checkbox>
            <Win95Checkbox
              checked={draft.lighting}
              onChange={(lighting) => setDraft((prev) => ({ ...prev, lighting }))}
            >
              {t('display.maze.lighting')}
            </Win95Checkbox>
          </div>
        </fieldset>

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
