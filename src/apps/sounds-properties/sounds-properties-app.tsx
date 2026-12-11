import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Listbox } from '../../components/win95-listbox'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { Win95Select, type Win95SelectOption } from '../../components/win95-select'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import {
  DEFAULT_SOUND_EVENTS,
  SILENT_SOUND_EVENTS,
  getAudioSettings,
  previewSound,
  setSoundSchemeAndEvents,
  type SoundEffect,
  type SoundEventMap,
  type SoundSchemeId,
  type SystemSoundEventId,
} from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'

const EVENT_ROWS: readonly { id: SystemSoundEventId; labelKey: TranslationKey }[] = [
  { id: 'startup', labelKey: 'sounds.evStartup' },
  { id: 'shutdown', labelKey: 'sounds.evShutdown' },
  { id: 'defaultBeep', labelKey: 'sounds.evDefaultBeep' },
  { id: 'criticalStop', labelKey: 'sounds.evCriticalStop' },
  { id: 'exclamation', labelKey: 'sounds.evExclamation' },
  { id: 'asterisk', labelKey: 'sounds.evAsterisk' },
  { id: 'programNotify', labelKey: 'sounds.evProgramNotify' },
  { id: 'menuCommand', labelKey: 'sounds.evMenuCommand' },
]

function SpeakerSmallGlyph({ active }: { active: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="5" width="3" height="4" fill={active ? '#808000' : '#808080'} />
      <polygon points="5,5 9,2 9,12 5,9" fill={active ? '#ffff00' : '#c0c0c0'} stroke="#000000" strokeWidth="1" />
      {active ? (
        <>
          <rect x="11" y="4" width="1" height="6" fill="#000080" />
          <rect x="13" y="3" width="1" height="8" fill="#000080" />
        </>
      ) : null}
    </svg>
  )
}

function PlayTriangleGlyph({ disabled }: { disabled: boolean }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
      <polygon points="2,1 9,5 2,9" fill={disabled ? '#808080' : '#000000'} />
    </svg>
  )
}

function eventsEqual(a: SoundEventMap, b: SoundEventMap): boolean {
  for (const row of EVENT_ROWS) {
    if (a[row.id] !== b[row.id]) return false
  }
  return true
}

export function SoundsPropertiesApp({ close }: AppWindowProps) {
  const { t } = useI18n()
  const initial = getAudioSettings()
  const [savedScheme, setSavedScheme] = useState<SoundSchemeId>(initial.scheme)
  const [savedEvents, setSavedEvents] = useState<SoundEventMap>(() => ({ ...initial.events }))

  const [draftScheme, setDraftScheme] = useState<SoundSchemeId>(savedScheme)
  const [draftEvents, setDraftEvents] = useState<SoundEventMap>(() => ({ ...savedEvents }))
  const [selectedEvent, setSelectedEvent] = useState<SystemSoundEventId>('startup')

  const dirty = draftScheme !== savedScheme || !eventsEqual(draftEvents, savedEvents)
  const selectedSound = draftEvents[selectedEvent]

  const effectOptions: Win95SelectOption<SoundEffect | 'none'>[] = [
    { value: 'none', label: t('sounds.none') },
    { value: 'startup', label: 'The Microsoft Sound.wav' },
    { value: 'shutdown', label: 'Logoff.wav' },
    { value: 'ding', label: 'Ding.wav' },
    { value: 'chord', label: 'Chord.wav' },
    { value: 'chimes', label: 'Chimes.wav' },
    { value: 'click', label: 'Start.wav' },
  ]

  const schemeOptions: Win95SelectOption<SoundSchemeId>[] = [
    { value: 'windows-default', label: t('sounds.schemeDefault') },
    { value: 'no-sounds', label: t('sounds.schemeNone') },
  ]

  const handleSchemeChange = (scheme: SoundSchemeId) => {
    setDraftScheme(scheme)
    setDraftEvents(
      scheme === 'no-sounds' ? { ...SILENT_SOUND_EVENTS } : { ...DEFAULT_SOUND_EVENTS },
    )
  }

  const handleEffectChange = (effect: SoundEffect | 'none') => {
    const nextEvents: SoundEventMap = { ...draftEvents, [selectedEvent]: effect }
    setDraftEvents(nextEvents)
    const allSilent = EVENT_ROWS.every((r) => nextEvents[r.id] === 'none')
    setDraftScheme(allSilent ? 'no-sounds' : 'windows-default')
  }

  const applyChanges = () => {
    setSoundSchemeAndEvents(draftScheme, draftEvents)
    setSavedScheme(draftScheme)
    setSavedEvents({ ...draftEvents })
  }

  return (
    <Win95PropertySheet
      tabs={[{ id: 'sounds', label: t('sounds.tabSounds') }]}
      activeTab="sounds"
      onTabChange={() => {}}
      onOk={() => {
        applyChanges()
        close()
      }}
      onCancel={close}
      onApply={applyChanges}
      applyDisabled={!dirty}
    >
      <div className="w95-sounds-tab">
        <div className="w95-sounds-section">
          <div className="w95-sounds-label">{t('sounds.eventsLabel')}</div>
          <Win95Listbox
            aria-label={t('sounds.eventsLabel')}
            className="w95-sounds-list"
            itemClassName="w95-sounds-row"
            value={selectedEvent}
            options={EVENT_ROWS.map((row) => ({
              value: row.id,
              label: (
                <>
                  <SpeakerSmallGlyph active={draftEvents[row.id] !== 'none'} />
                  <span>{t(row.labelKey)}</span>
                </>
              ),
            }))}
            onChange={setSelectedEvent}
            onDoubleClick={(id) => previewSound(draftEvents[id])}
          />
        </div>

        <fieldset className="w95-fieldset">
          <legend>{t('sounds.soundGroup')}</legend>
          <div className="w95-sounds-control-row">
            <div className="w95-sounds-name-col">
              <span className="w95-sounds-label">{t('sounds.nameLabel')}</span>
              <Win95Select
                aria-label={t('sounds.nameLabel')}
                value={selectedSound}
                options={effectOptions}
                width="100%"
                onChange={handleEffectChange}
              />
            </div>
            <div className="w95-sounds-preview-col">
              <span className="w95-sounds-label">{t('sounds.previewLabel')}</span>
              <Win95Button
                className="w95-sounds-play-btn"
                disabled={selectedSound === 'none'}
                aria-label={t('sounds.previewLabel')}
                onClick={() => previewSound(selectedSound)}
              >
                <PlayTriangleGlyph disabled={selectedSound === 'none'} />
              </Win95Button>
            </div>
          </div>
        </fieldset>

        <fieldset className="w95-fieldset">
          <legend>{t('sounds.schemesGroup')}</legend>
          <Win95Select
            aria-label={t('sounds.schemesGroup')}
            value={draftScheme}
            options={schemeOptions}
            width="100%"
            onChange={handleSchemeChange}
          />
        </fieldset>
      </div>
    </Win95PropertySheet>
  )
}
