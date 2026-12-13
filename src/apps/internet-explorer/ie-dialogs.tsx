import { useState, type FormEvent } from 'react'
import { Win95Button } from '../../components/win95-button'
import { Win95Dialog } from '../../components/win95-dialog'
import { useI18n } from '../../i18n/use-i18n'
import type { IeFavorite } from './ie-storage'

export function AddFavoriteDialog({
  defaultTitle,
  url,
  onAdd,
  onClose,
}: {
  defaultTitle: string
  url: string
  onAdd: (title: string, url: string) => void
  onClose: () => void
}) {
  const { t } = useI18n()
  const [title, setTitle] = useState(defaultTitle)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAdd(title.trim(), url)
    onClose()
  }

  return (
    <Win95Dialog
      title={t('ie.fav.addTitle')}
      onClose={onClose}
      dialogClassName="w95-ie-dialog"
    >
      <form className="w95-ie-dialog-form" onSubmit={handleSubmit}>
        <p className="w95-ie-dialog-desc">{t('ie.fav.addDesc')}</p>
        <label className="w95-ie-dialog-field">
          <span>{t('ie.fav.name')}</span>
          <input
            type="text"
            className="w95-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </label>
        <div className="w95-ie-dialog-url">
          <span>URL:</span> <code>{url}</code>
        </div>
        <div className="w95-ie-dialog-actions">
          <Win95Button type="submit" className="w95-btn--default">
            {t('common.ok')}
          </Win95Button>
          <Win95Button onClick={onClose}>{t('common.cancel')}</Win95Button>
        </div>
      </form>
    </Win95Dialog>
  )
}

export function OrganizeFavoritesDialog({
  favorites,
  onOpenUrl,
  onRemove,
  onReset,
  onClose,
}: {
  favorites: readonly IeFavorite[]
  onOpenUrl: (url: string) => void
  onRemove: (id: string) => void
  onReset: () => void
  onClose: () => void
}) {
  const { t } = useI18n()
  const [selectedId, setSelectedId] = useState<string | null>(favorites[0]?.id ?? null)
  const selected = favorites.find((f) => f.id === selectedId) ?? null

  return (
    <Win95Dialog
      title={t('ie.fav.organizeTitle')}
      onClose={onClose}
      dialogClassName="w95-ie-dialog w95-ie-dialog--wide"
    >
      <div className="w95-ie-dialog-form">
        <div className="w95-listbox w95-ie-fav-list" role="listbox">
          {favorites.map((fav) => (
            <button
              key={fav.id}
              type="button"
              role="option"
              aria-selected={selectedId === fav.id}
              className={`w95-listbox__item w95-ie-fav-row${selectedId === fav.id ? ' w95-listbox__item--active' : ''}`}
              onClick={() => setSelectedId(fav.id)}
              onDoubleClick={() => {
                onOpenUrl(fav.url)
                onClose()
              }}
            >
              <span className="w95-ie-fav-row__title">{fav.title}</span>
              <span className="w95-ie-fav-row__url">{fav.url}</span>
            </button>
          ))}
        </div>
        <div className="w95-ie-dialog-actions w95-ie-dialog-actions--spread">
          <div className="w95-ie-dialog-actions">
            <Win95Button
              disabled={!selected}
              onClick={() => {
                if (!selected) return
                onOpenUrl(selected.url)
                onClose()
              }}
            >
              {t('ie.fav.open')}
            </Win95Button>
            <Win95Button
              disabled={!selected}
              onClick={() => {
                if (!selected) return
                onRemove(selected.id)
                setSelectedId(null)
              }}
            >
              {t('ie.fav.delete')}
            </Win95Button>
            <Win95Button onClick={onReset}>{t('ie.fav.reset')}</Win95Button>
          </div>
          <Win95Button className="w95-btn--default" onClick={onClose}>
            {t('common.close')}
          </Win95Button>
        </div>
      </div>
    </Win95Dialog>
  )
}

export function HistoryDialog({
  history,
  currentIndex,
  onJump,
  onClose,
}: {
  history: readonly string[]
  currentIndex: number
  onJump: (index: number) => void
  onClose: () => void
}) {
  const { t } = useI18n()
  const [selectedIdx, setSelectedIdx] = useState(currentIndex)

  return (
    <Win95Dialog
      title={t('ie.history.title')}
      onClose={onClose}
      dialogClassName="w95-ie-dialog w95-ie-dialog--wide"
    >
      <div className="w95-ie-dialog-form">
        <div className="w95-listbox w95-ie-fav-list" role="listbox">
          {history.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              role="option"
              aria-selected={selectedIdx === idx}
              className={`w95-listbox__item w95-ie-fav-row${selectedIdx === idx ? ' w95-listbox__item--active' : ''}`}
              onClick={() => setSelectedIdx(idx)}
              onDoubleClick={() => {
                onJump(idx)
                onClose()
              }}
            >
              <span className="w95-ie-fav-row__title">
                {idx === currentIndex ? '▶ ' : ''}
                {url}
              </span>
            </button>
          ))}
        </div>
        <div className="w95-ie-dialog-actions">
          <Win95Button
            onClick={() => {
              onJump(selectedIdx)
              onClose()
            }}
          >
            {t('ie.fav.open')}
          </Win95Button>
          <Win95Button className="w95-btn--default" onClick={onClose}>
            {t('common.close')}
          </Win95Button>
        </div>
      </div>
    </Win95Dialog>
  )
}

export function ViewSourceDialog({
  url,
  sourceHtml,
  onSaveToNotepad,
  onClose,
}: {
  url: string
  sourceHtml: string
  onSaveToNotepad: () => void
  onClose: () => void
}) {
  const { t } = useI18n()
  return (
    <Win95Dialog
      title={`${t('ie.source.title')} - ${url}`}
      onClose={onClose}
      dialogClassName="w95-ie-dialog w95-ie-dialog--source"
    >
      <div className="w95-ie-dialog-form">
        <textarea
          className="w95-ie-source-area w95-bevel-in"
          readOnly
          value={sourceHtml}
          spellCheck={false}
        />
        <div className="w95-ie-dialog-actions">
          <Win95Button onClick={onSaveToNotepad}>{t('ie.source.openNotepad')}</Win95Button>
          <Win95Button className="w95-btn--default" onClick={onClose}>
            {t('common.close')}
          </Win95Button>
        </div>
      </div>
    </Win95Dialog>
  )
}

/** Authentic Windows 95 / IE 4.0 About Dialog (matching classic 4.72.3110.8 layout). */
export function AboutIeDialog({ onClose }: { onClose: () => void }) {
  const { locale, t } = useI18n()
  const isKo = locale === 'ko'

  return (
    <Win95Dialog
      title={t('ie.about.title')}
      onClose={onClose}
      dialogClassName="w95-ie-about-dialog"
      bodyClassName="w95-ie-about-body"
    >
      <div className="w95-ie-about-top">
        <div className="w95-ie-about-rule" aria-hidden="true">
          <span className="w95-ie-about-rule__elbow" />
          <img src="/icons/ie.png" alt="" width={28} height={28} />
        </div>

        <div className="w95-ie-about-brand">
          <img
            src="/ie/about-globe.png"
            alt=""
            width={72}
            height={72}
            draggable={false}
            className="w95-ie-about-globe"
          />

          <div className="w95-ie-about-wordmark">
            <div className="w95-ie-about-ms">Microsoft</div>
            <div className="w95-ie-about-ie">Internet</div>
            <div className="w95-ie-about-exp">
              Explorer<span>4.0</span>
            </div>
          </div>
        </div>

        <div className="w95-ie-about-meta">
          <div>{isKo ? '버전 4.72.3110.8' : 'Version: 4.72.3110.8'}</div>
          <div>{isKo ? '암호화 수준: 40-bit' : 'Cipher Strength: 40-bit'}</div>
          <div>{isKo ? '업데이트 버전: ;SP1a;' : 'Update Versions: ;SP1a;'}</div>
          <div className="w95-ie-about-pid">
            {isKo ? '제품 ID: 71929-932-2000023-12347' : 'Product ID: 71929-932-2000023-12347'}
          </div>
          <div className="w95-ie-about-copy">
            {isKo ? 'Windows 95 레트로 오프라인 에디션' : 'Windows 95 Retro Offline Edition'}
          </div>
        </div>
      </div>

      <div className="w95-ie-about-actions">
        <Win95Button className="w95-btn--default" onClick={onClose}>
          {t('common.ok')}
        </Win95Button>
      </div>
    </Win95Dialog>
  )
}
