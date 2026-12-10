import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'
import { readShowWelcomeOnStart, writeShowWelcomeOnStart } from './welcome-storage'

const TIP_KEYS: readonly TranslationKey[] = [
  'welcome.tip1',
  'welcome.tip2',
  'welcome.tip3',
  'welcome.tip4',
  'welcome.tip5',
]

function LightbulbIcon() {
  return (
    <svg
      className="w95-welcome__bulb"
      width="32"
      height="34"
      viewBox="0 0 32 34"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Shadow diamond */}
      <polygon points="16,33 3,24 16,15 29,24" fill="#808080" />
      {/* Teal base diamond */}
      <polygon
        points="15,31 3,22 15,13 27,22"
        fill="#7fd4d4"
        stroke="#000000"
        strokeWidth="1"
      />
      <polygon points="15,30 4,22 15,22" fill="#4aa0a0" />
      {/* Socket base */}
      <rect x="11" y="19" width="8" height="4" fill="#c0c0c0" stroke="#000000" strokeWidth="1" />
      <line x1="12" y1="21" x2="18" y2="21" stroke="#808080" strokeWidth="1" />
      <rect x="13" y="23" width="4" height="2" fill="#808080" stroke="#000000" strokeWidth="1" />
      {/* Bulb glass */}
      <path
        d="M15,2 C9.8,2 6,5.8 6,10.5 C6,13.6 8.2,15.8 10,17.8 L11,19 L19,19 L20,17.8 C21.8,15.8 24,13.6 24,10.5 C24,5.8 20.2,2 15,2 Z"
        fill="#ffff00"
        stroke="#000000"
        strokeWidth="1.2"
      />
      {/* Highlight */}
      <path d="M9.5,7.5 C10.5,5.5 12.2,4.6 14,4.4" stroke="#ffffff" strokeWidth="1.5" fill="none" />
      {/* Exclamation mark */}
      <rect x="14" y="6" width="2.2" height="6.5" fill="#000000" />
      <rect x="14" y="14" width="2.2" height="2.2" fill="#000000" />
    </svg>
  )
}

export function WelcomeApp({ close }: AppWindowProps) {
  const { locale, t } = useI18n()
  const [tipIndex, setTipIndex] = useState(0)
  const [specialView, setSpecialView] = useState<'whats-new' | 'reg' | null>(null)
  const [showNextTime, setShowNextTime] = useState(readShowWelcomeOnStart)

  const isEn = locale === 'en'

  const tipTitle =
    specialView === 'whats-new'
      ? t('welcome.whatsNewTitle')
      : specialView === 'reg'
        ? t('welcome.regTitle')
        : t('welcome.tipTitle')

  const tipBody =
    specialView === 'whats-new'
      ? t('welcome.whatsNewBody')
      : specialView === 'reg'
        ? t('welcome.regBody')
        : t(TIP_KEYS[tipIndex])

  const handleNextTip = () => {
    if (specialView) {
      setSpecialView(null)
    } else {
      setTipIndex((i) => (i + 1) % TIP_KEYS.length)
    }
  }

  const handleToggleShowNextTime = (checked: boolean) => {
    setShowNextTime(checked)
    writeShowWelcomeOnStart(checked)
  }

  return (
    <div className="w95-welcome">
      <div className="w95-welcome__banner">
        {isEn ? (
          <>
            <span className="w95-welcome__intro">{t('welcome.heading')}</span>
            <span className="w95-welcome__windows">Windows</span>
            <span className="w95-welcome__95">95</span>
          </>
        ) : (
          <>
            <span className="w95-welcome__windows">Windows</span>
            <span className="w95-welcome__95">95</span>
            <span className="w95-welcome__intro w95-welcome__intro--ko">
              에 오신 것을 환영합니다
            </span>
          </>
        )}
      </div>

      <div className="w95-welcome__grid">
        <div className="w95-welcome__tip">
          <div className="w95-welcome__tip-icon">
            <LightbulbIcon />
          </div>
          <div className="w95-welcome__tip-content">
            <p className="w95-welcome__tip-title">{tipTitle}</p>
            <p className="w95-welcome__tip-body">{tipBody}</p>
          </div>
        </div>

        <div className="w95-welcome__sidebar">
          <div className="w95-welcome__side-buttons">
            <Win95Button
              className="w95-welcome__btn"
              onClick={() => setSpecialView('whats-new')}
            >
              {isEn ? (
                <>
                  What&apos;s <u>N</u>ew
                </>
              ) : (
                t('welcome.whatsNew')
              )}
            </Win95Button>
            <Win95Button className="w95-welcome__btn" onClick={() => setSpecialView('reg')}>
              {isEn ? (
                <>
                  <u>O</u>nline Registration
                </>
              ) : (
                t('welcome.onlineReg')
              )}
            </Win95Button>
            <Win95Button className="w95-welcome__btn" onClick={handleNextTip}>
              {isEn ? (
                <>
                  Next <u>T</u>ip
                </>
              ) : (
                t('welcome.nextTip')
              )}
            </Win95Button>
          </div>

          <div className="w95-welcome__side-divider w95-divider" />
        </div>
      </div>

      <div className="w95-welcome__footer">
        <label className="w95-checkbox">
          <input
            type="checkbox"
            checked={showNextTime}
            onChange={(e) => handleToggleShowNextTime(e.target.checked)}
          />
          <span>
            {isEn ? (
              <>
                <u>S</u>how this Welcome Screen next time you start Windows
              </>
            ) : (
              t('welcome.showNextTime')
            )}
          </span>
        </label>

        <Win95Button className="w95-welcome__close w95-btn--default" onClick={close}>
          {t('common.close')}
        </Win95Button>
      </div>
    </div>
  )
}
