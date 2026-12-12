import { useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Checkbox } from '../../components/win95-checkbox'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95Radio } from '../../components/win95-radio'
import { useI18n } from '../../i18n/use-i18n'
import { CardBackArt } from './card-art'
import { DECK_BACKS, type DeckBackId, type ScoringMode, type SolitairePrefs } from './engine'

type DeckDialogProps = {
  currentDeck: DeckBackId
  onSelect: (deck: DeckBackId) => void
  onClose: () => void
}

export function DeckBackDialog({ currentDeck, onSelect, onClose }: DeckDialogProps) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<DeckBackId>(currentDeck)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSelect(selected)
    onClose()
  }

  return (
    <Win95Dialog
      title={t('solitaire.deck.title')}
      onClose={onClose}
      dialogClassName="w95-sol-deck-dialog"
    >
      <form className="w95-sol-dialog-form" onSubmit={handleSubmit}>
        <div className="w95-sol-deck-grid">
          {DECK_BACKS.map((deck) => (
            <button
              key={deck}
              type="button"
              className={`w95-sol-deck-choice${selected === deck ? ' is-selected' : ''}`}
              onClick={() => setSelected(deck)}
              onDoubleClick={() => {
                onSelect(deck)
                onClose()
              }}
              aria-pressed={selected === deck}
              title={t(`solitaire.deck.${deck}`)}
            >
              <CardBackArt deckBack={deck} />
            </button>
          ))}
        </div>

        <div className="w95-sol-deck-footer">
          <span className="w95-sol-deck-label">{t(`solitaire.deck.${selected}`)}</span>
          <div className="w95-sol-dialog-actions">
            <Win95Button type="submit" className="w95-btn--default">
              {t('common.ok')}
            </Win95Button>
            <Win95Button onClick={onClose}>{t('common.cancel')}</Win95Button>
          </div>
        </div>
      </form>
    </Win95Dialog>
  )
}

type OptionsDialogProps = {
  prefs: SolitairePrefs
  onApply: (next: SolitairePrefs, dealRequired: boolean) => void
  onClose: () => void
}

export function SolitaireOptionsDialog({ prefs, onApply, onClose }: OptionsDialogProps) {
  const { t } = useI18n()
  const [drawCount, setDrawCount] = useState<1 | 3>(prefs.drawCount)
  const [scoring, setScoring] = useState<ScoringMode>(prefs.scoring)
  const [timed, setTimed] = useState(prefs.timed)
  const [statusBar, setStatusBar] = useState(prefs.statusBar)
  const [outlineDragging, setOutlineDragging] = useState(prefs.outlineDragging)
  const [cumulativeVegas, setCumulativeVegas] = useState(prefs.cumulativeVegas)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const dealRequired = drawCount !== prefs.drawCount || scoring !== prefs.scoring
    onApply(
      {
        ...prefs,
        drawCount,
        scoring,
        timed,
        statusBar,
        outlineDragging,
        cumulativeVegas,
      },
      dealRequired,
    )
    onClose()
  }

  return (
    <Win95Dialog
      title={t('solitaire.options.title')}
      onClose={onClose}
      dialogClassName="w95-sol-options-dialog"
    >
      <form className="w95-sol-dialog-form" onSubmit={handleSubmit}>
        <div className="w95-sol-options-groups">
          <fieldset className="w95-groupbox">
            <legend>{t('solitaire.options.draw')}</legend>
            <div className="w95-sol-radio-col">
              <Win95Radio
                name="sol-draw"
                checked={drawCount === 1}
                onChange={() => setDrawCount(1)}
              >
                {t('solitaire.options.drawOne')}
              </Win95Radio>
              <Win95Radio
                name="sol-draw"
                checked={drawCount === 3}
                onChange={() => setDrawCount(3)}
              >
                {t('solitaire.options.drawThree')}
              </Win95Radio>
            </div>
          </fieldset>

          <fieldset className="w95-groupbox">
            <legend>{t('solitaire.options.scoring')}</legend>
            <div className="w95-sol-radio-col">
              <Win95Radio
                name="sol-scoring"
                checked={scoring === 'standard'}
                onChange={() => setScoring('standard')}
              >
                {t('solitaire.options.standard')}
              </Win95Radio>
              <Win95Radio
                name="sol-scoring"
                checked={scoring === 'vegas'}
                onChange={() => setScoring('vegas')}
              >
                {t('solitaire.options.vegas')}
              </Win95Radio>
              <Win95Radio
                name="sol-scoring"
                checked={scoring === 'none'}
                onChange={() => setScoring('none')}
              >
                {t('solitaire.options.none')}
              </Win95Radio>
            </div>
          </fieldset>
        </div>

        <div className="w95-sol-options-checks">
          <Win95Checkbox checked={timed} onChange={setTimed}>
            {t('solitaire.options.timed')}
          </Win95Checkbox>
          <Win95Checkbox checked={statusBar} onChange={setStatusBar}>
            {t('solitaire.options.statusBar')}
          </Win95Checkbox>
          <Win95Checkbox checked={outlineDragging} onChange={setOutlineDragging}>
            {t('solitaire.options.outlineDragging')}
          </Win95Checkbox>
          <Win95Checkbox
            checked={cumulativeVegas}
            disabled={scoring !== 'vegas'}
            onChange={setCumulativeVegas}
          >
            {t('solitaire.options.keepScore')}
          </Win95Checkbox>
        </div>

        <div className="w95-sol-dialog-actions">
          <Win95Button type="submit" className="w95-btn--default">
            {t('common.ok')}
          </Win95Button>
          <Win95Button onClick={onClose}>{t('common.cancel')}</Win95Button>
        </div>
      </form>
    </Win95Dialog>
  )
}
