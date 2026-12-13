import { useEffect, useRef, useState } from 'react'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { Win95Radio } from '../../components/win95-radio'
import { Win95Select, type Win95SelectOption } from '../../components/win95-select'
import { Win95Slider } from '../../components/win95-slider'
import { useI18n } from '../../i18n/use-i18n'
import {
  ANIM_APPSTART_FRAMES,
  ANIM_WAIT_FRAMES,
  preloadAnimatedCursors,
  pulseBusy,
} from '../../lib/busy-cursor'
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
  const src = handedness === 'right' ? '/mouse/mouse-right.png' : '/mouse/mouse-left.png'
  return (
    <img
      src={src}
      alt=""
      width={83}
      height={80}
      draggable={false}
      className="w95-mouse-illus-img"
    />
  )
}

const JACK_OPEN_END = 19
const JACK_CLOSE_START = 24
const JACK_CLOSE_END = 27
const JACK_FRAME_MS = 67

function JackInTheBoxGlyph({ popped }: { popped: boolean }) {
  const [frame, setFrame] = useState(popped ? JACK_OPEN_END : 0)
  const prevPoppedRef = useRef(popped)

  useEffect(() => {
    if (prevPoppedRef.current === popped) return
    prevPoppedRef.current = popped

    const sequence = popped
      ? Array.from({ length: JACK_OPEN_END }, (_, i) => i + 1)
      : [...Array.from({ length: JACK_CLOSE_END - JACK_CLOSE_START + 1 }, (_, i) => JACK_CLOSE_START + i), 0]

    let step = 0
    const id = window.setInterval(() => {
      setFrame(sequence[step])
      step += 1
      if (step >= sequence.length) {
        window.clearInterval(id)
      }
    }, JACK_FRAME_MS)

    return () => window.clearInterval(id)
  }, [popped])

  return (
    <span
      className="w95-mouse-jack-sprite"
      style={{ backgroundPosition: `${-frame * 48}px 0` }}
      aria-hidden="true"
    />
  )
}

function PointerGlyph({
  role,
  scheme,
  animFrame,
}: {
  role: 'normal' | 'help' | 'working' | 'busy' | 'beam'
  scheme: PointerSchemeId
  animFrame: number
}) {
  let src: string
  if (role === 'normal') {
    src =
      scheme === 'retro-cross'
        ? '/cursors/cross.png'
        : scheme === 'inverted'
          ? '/cursors/inv-arrow.png'
          : scheme === 'large'
            ? '/cursors/large-arrow.png'
            : '/cursors/arrow.png'
  } else if (role === 'help') {
    src =
      scheme === 'inverted'
        ? '/cursors/inv-help.png'
        : scheme === 'large'
          ? '/cursors/large-help.png'
          : '/cursors/help.png'
  } else if (role === 'working') {
    src =
      scheme === 'animated'
        ? ANIM_APPSTART_FRAMES[animFrame % ANIM_APPSTART_FRAMES.length]
        : scheme === 'inverted'
          ? '/cursors/inv-appstarting.png'
          : scheme === 'large'
            ? '/cursors/large-appstarting.png'
            : '/cursors/appstarting.png'
  } else if (role === 'busy') {
    src =
      scheme === 'animated'
        ? ANIM_WAIT_FRAMES[animFrame % ANIM_WAIT_FRAMES.length]
        : scheme === 'inverted'
          ? '/cursors/inv-wait.png'
          : scheme === 'large'
            ? '/cursors/large-wait.png'
            : '/cursors/wait.png'
  } else {
    src = scheme === 'large' ? '/cursors/large-beam.png' : '/cursors/beam.png'
  }

  return (
    <img
      src={src}
      alt=""
      width={32}
      height={32}
      draggable={false}
      className="w95-mouse-ptr-img"
    />
  )
}

export function MousePropertiesApp({ close }: AppWindowProps) {
  const { t } = useI18n()
  const [saved, setSaved] = useState<MouseSettings>(loadMouseSettings)
  const [draft, setDraft] = useState<MouseSettings>(saved)
  const [tab, setTab] = useState<MouseTab>('buttons')
  const [jackPopped, setJackPopped] = useState(false)
  const [animFrame, setAnimFrame] = useState(0)
  const lastClickRef = useRef(0)

  // Live preview animation inside the Pointers tab when "Windows Animated" is selected
  useEffect(() => {
    if (tab !== 'pointers' || draft.pointerScheme !== 'animated') return
    preloadAnimatedCursors()
    const id = window.setInterval(() => {
      setAnimFrame((f) => f + 1)
    }, 140)
    return () => window.clearInterval(id)
  }, [tab, draft.pointerScheme])

  const dirty =
    draft.handedness !== saved.handedness ||
    draft.doubleClickSpeed !== saved.doubleClickSpeed ||
    draft.pointerScheme !== saved.pointerScheme

  const applyChanges = () => {
    const schemeChanged = draft.pointerScheme !== saved.pointerScheme
    saveMouseSettings(draft)
    setSaved(draft)
    if (schemeChanged) {
      pulseBusy('appstarting', draft.pointerScheme === 'animated' ? 1100 : 750)
    }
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
    { value: 'animated', label: t('mouse.schemeAnimated') },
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
                <PointerGlyph
                  role={role.id}
                  scheme={draft.pointerScheme}
                  animFrame={animFrame}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </Win95PropertySheet>
  )
}
