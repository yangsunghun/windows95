import { useState } from 'react'
import { Win95Button } from '../../components/win95-button'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'
import { readShowWelcomeOnStart, writeShowWelcomeOnStart } from './welcome-storage'

type SpecialView = 'tour' | 'whats-new' | 'reg' | null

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
      height="32"
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Drop shadow under diamond */}
      <polygon points="16,31 3,22 16,13 29,22" fill="#808080" />
      {/* Cyan/Teal diamond base */}
      <polygon
        points="15,29 3,20 15,11 27,20"
        fill="#80ffff"
        stroke="#000000"
        strokeWidth="1"
      />
      {/* Left/bottom facet shading */}
      <polygon points="15,28 4,20 15,20" fill="#00a8a8" />
      <polygon points="15,28 26,20 15,20" fill="#40d4d4" />
      {/* Metal screw socket */}
      <rect x="11" y="18" width="8" height="4" fill="#c0c0c0" stroke="#000000" strokeWidth="1" />
      <line x1="12" y1="20" x2="18" y2="20" stroke="#808080" strokeWidth="1" />
      <rect x="13" y="22" width="4" height="2" fill="#808080" stroke="#000000" strokeWidth="1" />
      {/* Yellow lightbulb glass */}
      <path
        d="M15,1 C10,1 7,4.6 7,9.2 C7,12.2 8.8,14.3 10.4,16.4 L11,18 L19,18 L19.6,16.4 C21.2,14.3 23,12.2 23,9.2 C23,4.6 20,1 15,1 Z"
        fill="#ffff00"
        stroke="#000000"
        strokeWidth="1.2"
      />
      {/* Specular highlight */}
      <rect x="9" y="6" width="2" height="2" fill="#ffffff" />
      <rect x="10" y="4" width="2" height="2" fill="#ffffff" />
      {/* Black exclamation mark inside bulb */}
      <rect x="14" y="5" width="2" height="6" fill="#000000" />
      <rect x="14" y="13" width="2" height="2" fill="#000000" />
    </svg>
  )
}

export function WelcomeApp({ close }: AppWindowProps) {
  const { locale, t } = useI18n()
  const [tipIndex, setTipIndex] = useState(0)
  const [specialView, setSpecialView] = useState<SpecialView>(null)
  const [showNextTime, setShowNextTime] = useState(readShowWelcomeOnStart)

  const isEn = locale === 'en'

  const tipTitle =
    specialView === 'tour'
      ? t('welcome.tourTitle')
      : specialView === 'whats-new'
        ? t('welcome.whatsNewTitle')
        : specialView === 'reg'
          ? t('welcome.regTitle')
          : t('welcome.tipTitle')

  const tipBody =
    specialView === 'tour'
      ? t('welcome.tourBody')
      : specialView === 'whats-new'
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
              를 시작합니다.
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
            <Win95Button className="w95-welcome__btn" onClick={() => setSpecialView('tour')}>
              {isEn ? (
                <>
                  <u>W</u>indows Tour
                </>
              ) : (
                <>
                  Windows 자습서(<u>W</u>)
                </>
              )}
            </Win95Button>
            <Win95Button
              className="w95-welcome__btn"
              onClick={() => setSpecialView('whats-new')}
            >
              {isEn ? (
                <>
                  What&apos;s <u>N</u>ew
                </>
              ) : (
                <>
                  새로운 기능(<u>N</u>)
                </>
              )}
            </Win95Button>
            <Win95Button className="w95-welcome__btn" onClick={() => setSpecialView('reg')}>
              {isEn ? (
                <>
                  <u>O</u>nline Registration
                </>
              ) : (
                <>
                  온라인 등록(<u>O</u>)
                </>
              )}
            </Win95Button>
            <Win95Button className="w95-welcome__btn" onClick={handleNextTip}>
              {isEn ? (
                <>
                  Next <u>T</u>ip
                </>
              ) : (
                <>
                  다음 내용(<u>T</u>)
                </>
              )}
            </Win95Button>
          </div>

          <div className="w95-welcome__side-divider w95-divider" />
        </div>
      </div>

      <div className="w95-welcome__footer">
        <label className="w95-checkbox w95-welcome__checkbox">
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
              <>
                Windows를 시작할 때마다 이 화면 표시(<u>S</u>)
              </>
            )}
          </span>
        </label>

        <Win95Button className="w95-welcome__close" onClick={close}>
          {t('common.close')}
        </Win95Button>
      </div>
    </div>
  )
}
