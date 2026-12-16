import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Checkbox } from '../../components/win95-checkbox'
import { Win95Dialog } from '../../components/win95-dialog'
import { Win95Radio } from '../../components/win95-radio'
import { Win95Tab, Win95TabBody, Win95Tabs } from '../../components/win95-tabs'
import { useI18n } from '../../i18n/use-i18n'
import { CardBackArt } from './card-art'
import {
  DECK_BACKS,
  formatSolitaireScore,
  type DeckBackId,
  type ScoringMode,
  type SolitairePrefs,
} from './engine'
import {
  drawKeyForCount,
  type SolitaireDrawKey,
  type SolitaireRankingStore,
  type SolitaireRecordCandidate,
} from './records'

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
          <fieldset className="w95-fieldset">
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

          <fieldset className="w95-fieldset">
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

function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

type NewRecordDialogProps = {
  candidate: SolitaireRecordCandidate
  rank: number
  timeBonus: number
  defaultName: string
  onSubmit: (name: string) => void
  onSkip: () => void
}

export function SolitaireNewRecordDialog({
  candidate,
  rank,
  timeBonus,
  defaultName,
  onSubmit,
  onSkip,
}: NewRecordDialogProps) {
  const { t } = useI18n()
  const [name, setName] = useState(() => defaultName || t('solitaire.rankings.anonymous'))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.focus()
    input.select()
  }, [])

  const modeLabel =
    candidate.drawCount === 3
      ? t('solitaire.rankings.tabDraw3')
      : t('solitaire.rankings.tabDraw1')

  const scoreText =
    candidate.scoring === 'none'
      ? '-'
      : formatSolitaireScore(candidate.score, candidate.scoring)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit(name.trim() || t('solitaire.rankings.anonymous'))
  }

  return (
    <Win95Dialog
      title={t('solitaire.rankings.newTitle')}
      dialogClassName="w95-sol-record-dialog"
      onClose={onSkip}
    >
      <form className="w95-sol-dialog-form" onSubmit={handleSubmit}>
        <p className="w95-sol-record-prompt">
          {t('solitaire.rankings.newPrompt', { mode: modeLabel, rank })}
        </p>
        <div className="w95-sol-record-stats w95-tray">
          <span>
            {t('solitaire.score')}: <strong>{scoreText}</strong>
          </span>
          <span>
            {t('solitaire.time')}: <strong>{formatDuration(candidate.seconds)}</strong>
          </span>
          <span>
            {t('solitaire.rankings.colMoves')}: <strong>{candidate.moves}</strong>
          </span>
        </div>
        {timeBonus > 0 && (
          <p className="w95-sol-record-bonus">
            {t('solitaire.victoryBonus', { bonus: timeBonus })}
          </p>
        )}
        <label className="w95-sol-record-field">
          <span>{t('solitaire.rankings.nameLabel')}</span>
          <input
            ref={inputRef}
            type="text"
            className="w95-input w95-bevel-in"
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="w95-sol-dialog-actions">
          <Win95Button type="submit" className="w95-btn--default">
            {t('common.ok')}
          </Win95Button>
          <Win95Button onClick={onSkip}>{t('common.cancel')}</Win95Button>
        </div>
      </form>
    </Win95Dialog>
  )
}

type RankingsDialogProps = {
  store: SolitaireRankingStore
  initialDrawCount: 1 | 3
  highlightId?: string | null
  onReset: (mode: SolitaireDrawKey) => void
  onClose: () => void
}

export function SolitaireRankingsDialog({
  store,
  initialDrawCount,
  highlightId = null,
  onReset,
  onClose,
}: RankingsDialogProps) {
  const { t } = useI18n()
  const [tab, setTab] = useState<SolitaireDrawKey>(() => drawKeyForCount(initialDrawCount))
  const rows = store[tab]

  return (
    <Win95Dialog
      title={t('solitaire.rankings.title')}
      dialogClassName="w95-sol-rankings-dialog"
      onClose={onClose}
    >
      <div className="w95-sol-dialog-form">
        <div>
          <Win95Tabs value={tab} onChange={setTab}>
            <Win95Tab value="draw1">{t('solitaire.rankings.tabDraw1')}</Win95Tab>
            <Win95Tab value="draw3">{t('solitaire.rankings.tabDraw3')}</Win95Tab>
          </Win95Tabs>
          <Win95TabBody className="w95-sol-rankings-body">
            <div className="w95-sol-rankings-list w95-bevel-in">
              <div className="w95-sol-rankings-header">
                <span className="w95-bevel-out w95-sol-rankings-col--rank">
                  {t('solitaire.rankings.colRank')}
                </span>
                <span className="w95-bevel-out">{t('solitaire.rankings.colName')}</span>
                <span className="w95-bevel-out w95-sol-rankings-col--num">
                  {t('solitaire.rankings.colScore')}
                </span>
                <span className="w95-bevel-out w95-sol-rankings-col--num">
                  {t('solitaire.rankings.colTime')}
                </span>
                <span className="w95-bevel-out w95-sol-rankings-col--num">
                  {t('solitaire.rankings.colMoves')}
                </span>
              </div>
              <div className="w95-sol-rankings-rows">
                {rows.length === 0 ? (
                  <p className="w95-sol-rankings-empty">{t('solitaire.rankings.empty')}</p>
                ) : (
                  rows.map((entry, idx) => {
                    const isHighlighted = highlightId === entry.id
                    const scoreLabel =
                      entry.scoring === 'none'
                        ? '-'
                        : formatSolitaireScore(entry.score, entry.scoring)
                    return (
                      <div
                        key={entry.id}
                        className={`w95-sol-rankings-row${isHighlighted ? ' is-highlighted' : ''}`}
                      >
                        <span className="w95-sol-rankings-col--rank">{idx + 1}</span>
                        <span className="w95-sol-rankings-name">
                          {entry.name || t('solitaire.rankings.anonymous')}
                        </span>
                        <span className="w95-sol-rankings-col--num">{scoreLabel}</span>
                        <span className="w95-sol-rankings-col--num">
                          {formatDuration(entry.seconds)}
                        </span>
                        <span className="w95-sol-rankings-col--num">{entry.moves}</span>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </Win95TabBody>
        </div>

        <div className="w95-sol-rankings-footer">
          <Win95Button disabled={rows.length === 0} onClick={() => onReset(tab)}>
            {t('solitaire.rankings.reset')}
          </Win95Button>
          <Win95Button className="w95-btn--default" onClick={onClose}>
            {t('common.ok')}
          </Win95Button>
        </div>
      </div>
    </Win95Dialog>
  )
}
