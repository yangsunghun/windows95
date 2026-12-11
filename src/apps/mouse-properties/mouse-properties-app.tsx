import { useRef, useState } from 'react'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { Win95Radio } from '../../components/win95-radio'
import { Win95Select, type Win95SelectOption } from '../../components/win95-select'
import { Win95Slider } from '../../components/win95-slider'
import { useI18n } from '../../i18n/use-i18n'
import {
  getDoubleClickThresholdMs,
  loadMouseSettings,
  saveMouseSettings,
  type MouseHandedness,
  type MouseSettings,
  type PointerSchemeId,
} from '../../lib/mouse-settings'
import { playSound } from '../../lib/sound-engine'
import type { AppWindowProps } from '../types'

type MouseTab = 'buttons' | 'pointers'

function MouseIllustration({ handedness }: { handedness: MouseHandedness }) {
  const leftActive = handedness === 'right'
  const rightActive = handedness === 'left'
  return (
    <svg width="64" height="72" viewBox="0 0 64 72" shapeRendering="crispEdges" aria-hidden="true">
      {/* Cord */}
      <path d="M31 2h2v10h-2z" fill="#000000" />
      {/* Drop shadow */}
      <rect x="16" y="16" width="36" height="52" rx="14" fill="#808080" />
      {/* Body */}
      <rect x="13" y="13" width="36" height="52" rx="14" fill="#dfdfdf" stroke="#000000" strokeWidth="2" />
      {/* Left button */}
      <path
        d="M15 27 C15 17 20 15 30 15 L30 33 L15 33 Z"
        fill={leftActive ? '#000080' : '#c0c0c0'}
        stroke="#000000"
        strokeWidth="1.5"
      />
      {/* Right button */}
      <path
        d="M32 15 C42 15 47 17 47 27 L47 33 L32 33 Z"
        fill={rightActive ? '#000080' : '#c0c0c0'}
        stroke="#000000"
        strokeWidth="1.5"
      />
      {/* Divider & highlight */}
      <rect x="16" y="34" width="30" height="2" fill="#808080" />
      <rect x="16" y="36" width="30" height="1" fill="#ffffff" />
      <rect x="30" y="15" width="2" height="18" fill="#000000" />
    </svg>
  )
}

function JackInTheBoxGlyph({ popped }: { popped: boolean }) {
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" shapeRendering="crispEdges" aria-hidden="true">
      {/* Clown popping out when popped */}
      {popped ? (
        <>
          {/* Spring */}
          <rect x="22" y="21" width="4" height="8" fill="#808080" />
          <rect x="20" y="22" width="8" height="2" fill="#000000" />
          <rect x="20" y="25" width="8" height="2" fill="#000000" />
          {/* Jester hat */}
          <polygon points="15,12 24,3 33,12" fill="#ff0000" stroke="#000000" strokeWidth="1" />
          <rect x="22" y="2" width="4" height="3" fill="#ffff00" />
          {/* Face */}
          <rect x="17" y="12" width="14" height="10" fill="#ffffff" stroke="#000000" strokeWidth="1" />
          <rect x="20" y="15" width="2" height="2" fill="#000080" />
          <rect x="26" y="15" width="2" height="2" fill="#000080" />
          <rect x="23" y="17" width="2" height="2" fill="#ff0000" />
          <rect x="20" y="20" width="8" height="1" fill="#000000" />
          {/* Collar */}
          <rect x="16" y="22" width="16" height="3" fill="#008080" stroke="#000000" strokeWidth="1" />
          {/* Open lid hinged left */}
          <polygon points="8,28 14,16 18,18 12,30" fill="#ffff00" stroke="#000000" strokeWidth="1" />
        </>
      ) : (
        <>
          {/* Closed lid */}
          <rect x="10" y="23" width="28" height="5" fill="#ffff00" stroke="#000000" strokeWidth="1" />
          <rect x="21" y="20" width="6" height="3" fill="#ff0000" stroke="#000000" strokeWidth="1" />
        </>
      )}

      {/* Music box body */}
      <rect x="11" y="28" width="26" height="16" fill="#000080" stroke="#000000" strokeWidth="1" />
      <rect x="13" y="30" width="22" height="12" fill="#008080" />
      {/* Diamond motif */}
      <polygon points="24,31 30,36 24,41 18,36" fill="#ffff00" stroke="#000000" strokeWidth="1" />
      {/* Side crank */}
      <rect x="37" y="34" width="4" height="2" fill="#808080" />
      <rect x="40" y="31" width="2" height="6" fill="#000000" />
      <rect x="39" y="30" width="4" height="2" fill="#ff0000" />
    </svg>
  )
}

function PointerGlyph({
  role,
  scheme,
}: {
  role: 'normal' | 'help' | 'working' | 'busy' | 'beam'
  scheme: PointerSchemeId
}) {
  const fill = scheme === 'inverted' ? '#000000' : '#ffffff'
  const stroke = scheme === 'inverted' ? '#ffffff' : '#000000'
  const scale = scheme === 'large' ? 1.2 : 1

  if (scheme === 'retro-cross' && role === 'normal') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="11" y="3" width="2" height="18" fill="#000000" />
        <rect x="3" y="11" width="18" height="2" fill="#000000" />
        <rect x="11" y="11" width="2" height="2" fill="#ffffff" />
      </svg>
    )
  }

  if (role === 'busy') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="6" y="3" width="12" height="2" fill="#000000" />
        <rect x="6" y="19" width="12" height="2" fill="#000000" />
        <polygon points="7,5 17,5 13,12 17,19 7,19 11,12" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <polygon points="10,7 14,7 12,11" fill="#008080" />
        <polygon points="10,17 14,17 12,14" fill="#008080" />
      </svg>
    )
  }

  if (role === 'beam') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="8" y="4" width="8" height="2" fill="#000000" />
        <rect x="11" y="5" width="2" height="14" fill="#000000" />
        <rect x="8" y="18" width="8" height="2" fill="#000000" />
      </svg>
    )
  }

  return (
    <svg width="24" height="24" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      <g transform={`scale(${scale})`}>
        <polygon
          points="4,2 4,17 8,13 11,19 13,18 10,12 15,12"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.3"
        />
      </g>
      {role === 'help' ? (
        <text x="14" y="21" fontSize="11" fontWeight="bold" fill="#000000">
          ?
        </text>
      ) : null}
      {role === 'working' ? (
        <g transform="translate(13, 12)">
          <rect x="0" y="0" width="8" height="10" fill="#ffffff" stroke="#000000" strokeWidth="1" />
          <polygon points="1,1 7,1 4,5 7,9 1,9 4,5" fill="#008080" />
        </g>
      ) : null}
    </svg>
  )
}

export function MousePropertiesApp({ close }: AppWindowProps) {
  const { t } = useI18n()
  const [saved, setSaved] = useState<MouseSettings>(loadMouseSettings)
  const [draft, setDraft] = useState<MouseSettings>(saved)
  const [tab, setTab] = useState<MouseTab>('buttons')
  const [jackPopped, setJackPopped] = useState(false)
  const lastClickRef = useRef(0)

  const dirty =
    draft.handedness !== saved.handedness ||
    draft.doubleClickSpeed !== saved.doubleClickSpeed ||
    draft.pointerScheme !== saved.pointerScheme

  const applyChanges = () => {
    saveMouseSettings(draft)
    setSaved(draft)
  }

  const handleTestClick = () => {
    const now = Date.now()
    const threshold = getDoubleClickThresholdMs(draft.doubleClickSpeed)
    if (now - lastClickRef.current <= threshold) {
      lastClickRef.current = 0
      setJackPopped((prev) => !prev)
      playSound('click')
    } else {
      lastClickRef.current = now
    }
  }

  const schemeOptions: Win95SelectOption<PointerSchemeId>[] = [
    { value: 'default', label: t('mouse.schemeDefault') },
    { value: 'inverted', label: t('mouse.schemeInverted') },
    { value: 'large', label: t('mouse.schemeLarge') },
    { value: 'retro-cross', label: t('mouse.schemeCross') },
  ]

  const pointerRoles: { id: 'normal' | 'help' | 'working' | 'busy' | 'beam'; label: string }[] = [
    { id: 'normal', label: t('mouse.ptrNormal') },
    { id: 'help', label: t('mouse.ptrHelp') },
    { id: 'working', label: t('mouse.ptrWorking') },
    { id: 'busy', label: t('mouse.ptrBusy') },
    { id: 'beam', label: t('mouse.ptrBeam') },
  ]

  return (
    <Win95PropertySheet
      tabs={[
        { id: 'buttons', label: t('mouse.tabButtons') },
        { id: 'pointers', label: t('mouse.tabPointers') },
      ]}
      activeTab={tab}
      onTabChange={setTab}
      onOk={() => {
        applyChanges()
        close()
      }}
      onCancel={close}
      onApply={applyChanges}
      applyDisabled={!dirty}
    >
      {tab === 'buttons' ? (
        <div className="w95-mouse-tab">
          <fieldset className="w95-fieldset">
            <legend>{t('mouse.buttonConfig')}</legend>
            <div className="w95-mouse-config-row">
              <div className="w95-radio-group" role="radiogroup" aria-label={t('mouse.buttonConfig')}>
                <Win95Radio
                  name="w95-mouse-hand"
                  checked={draft.handedness === 'right'}
                  onChange={() => setDraft((prev) => ({ ...prev, handedness: 'right' }))}
                >
                  {t('mouse.rightHanded')}
                </Win95Radio>
                <Win95Radio
                  name="w95-mouse-hand"
                  checked={draft.handedness === 'left'}
                  onChange={() => setDraft((prev) => ({ ...prev, handedness: 'left' }))}
                >
                  {t('mouse.leftHanded')}
                </Win95Radio>
                <p className="w95-mouse-hint">
                  {draft.handedness === 'right'
                    ? t('mouse.rightHandHint')
                    : t('mouse.leftHandHint')}
                </p>
              </div>
              <div className="w95-mouse-illus">
                <MouseIllustration handedness={draft.handedness} />
              </div>
            </div>
          </fieldset>

          <fieldset className="w95-fieldset">
            <legend>{t('mouse.doubleClickGroup')}</legend>
            <p className="w95-mouse-desc">{t('mouse.doubleClickDesc')}</p>
            <div className="w95-mouse-speed-row">
              <div className="w95-mouse-slider-col">
                <div className="w95-mouse-slider-labels">
                  <span>{t('mouse.slow')}</span>
                  <span>{t('mouse.fast')}</span>
                </div>
                <Win95Slider
                  min={1}
                  max={10}
                  step={1}
                  aria-label={t('mouse.doubleClickGroup')}
                  value={draft.doubleClickSpeed}
                  onChange={(doubleClickSpeed) =>
                    setDraft((prev) => ({
                      ...prev,
                      doubleClickSpeed,
                    }))
                  }
                />
              </div>
              <div className="w95-mouse-test-col">
                <span className="w95-mouse-test-label">{t('mouse.testArea')}</span>
                <button
                  type="button"
                  className="w95-mouse-test-box w95-bevel-in"
                  aria-label={t('mouse.testArea')}
                  onClick={handleTestClick}
                >
                  <JackInTheBoxGlyph popped={jackPopped} />
                </button>
              </div>
            </div>
          </fieldset>
        </div>
      ) : (
        <div className="w95-mouse-tab">
          <fieldset className="w95-fieldset">
            <legend>{t('mouse.schemeGroup')}</legend>
            <Win95Select
              aria-label={t('mouse.schemeGroup')}
              value={draft.pointerScheme}
              options={schemeOptions}
              width="100%"
              onChange={(pointerScheme) =>
                setDraft((prev) => ({ ...prev, pointerScheme }))
              }
            />
          </fieldset>

          <div className="w95-mouse-ptr-list w95-bevel-in" role="list">
            {pointerRoles.map((role) => (
              <div key={role.id} className="w95-mouse-ptr-row" role="listitem">
                <span>{role.label}</span>
                <PointerGlyph role={role.id} scheme={draft.pointerScheme} />
              </div>
            ))}
          </div>
        </div>
      )}
    </Win95PropertySheet>
  )
}
