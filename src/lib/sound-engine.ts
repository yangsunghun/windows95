import { useSyncExternalStore } from 'react'

export type SoundEffect = 'startup' | 'shutdown' | 'ding' | 'chord' | 'chimes' | 'click'

export type SoundSchemePresetId = 'utopia' | 'musica' | 'robotz' | 'jungle'

export type SoundClipId =
  | SoundEffect
  | `${SoundSchemePresetId}-start`
  | `${SoundSchemePresetId}-exit`
  | `${SoundSchemePresetId}-default`
  | `${SoundSchemePresetId}-critical`
  | `${SoundSchemePresetId}-exclamation`
  | `${SoundSchemePresetId}-asterisk`
  | `${SoundSchemePresetId}-open`
  | `${SoundSchemePresetId}-menu`

export type SoundSchemeId = 'windows-default' | 'no-sounds' | SoundSchemePresetId

export type SystemSoundEventId =
  | 'startup'
  | 'shutdown'
  | 'defaultBeep'
  | 'criticalStop'
  | 'exclamation'
  | 'asterisk'
  | 'programNotify'
  | 'menuCommand'

export type SoundEventMap = Record<SystemSoundEventId, SoundClipId | 'none'>

export type AudioSettings = {
  volume: number // 0..100
  muted: boolean
  scheme: SoundSchemeId
  events: SoundEventMap
}

export type SoundClipMeta = {
  id: SoundClipId
  label: string
  url: string
  fallback: SoundEffect
}

export const SOUND_CLIP_CATALOG: readonly SoundClipMeta[] = [
  { id: 'startup', label: 'The Microsoft Sound.wav', url: '/sounds/the-microsoft-sound.wav', fallback: 'startup' },
  { id: 'shutdown', label: 'Tada.wav', url: '/sounds/tada.wav', fallback: 'shutdown' },
  { id: 'ding', label: 'Ding.wav', url: '/sounds/ding.wav', fallback: 'ding' },
  { id: 'chord', label: 'Chord.wav', url: '/sounds/chord.wav', fallback: 'chord' },
  { id: 'chimes', label: 'Chimes.wav', url: '/sounds/chimes.wav', fallback: 'chimes' },
  { id: 'click', label: 'Start.wav', url: '/sounds/start.wav', fallback: 'click' },
  // Utopia Sound Scheme
  { id: 'utopia-start', label: 'Utopia Windows Start.wav', url: '/sounds/utopia/start.wav', fallback: 'startup' },
  { id: 'utopia-exit', label: 'Utopia Windows Exit.wav', url: '/sounds/utopia/exit.wav', fallback: 'shutdown' },
  { id: 'utopia-default', label: 'Utopia Default.wav', url: '/sounds/utopia/default.wav', fallback: 'ding' },
  { id: 'utopia-critical', label: 'Utopia Critical Stop.wav', url: '/sounds/utopia/critical.wav', fallback: 'chord' },
  { id: 'utopia-exclamation', label: 'Utopia Exclamation.wav', url: '/sounds/utopia/exclamation.wav', fallback: 'chord' },
  { id: 'utopia-asterisk', label: 'Utopia Asterisk.wav', url: '/sounds/utopia/asterisk.wav', fallback: 'ding' },
  { id: 'utopia-open', label: 'Utopia Open.wav', url: '/sounds/utopia/open.wav', fallback: 'chimes' },
  { id: 'utopia-menu', label: 'Utopia Menu Command.wav', url: '/sounds/utopia/menu.wav', fallback: 'click' },
  // Musica Sound Scheme
  { id: 'musica-start', label: 'Musica Windows Start.wav', url: '/sounds/musica/start.wav', fallback: 'startup' },
  { id: 'musica-exit', label: 'Musica Windows Exit.wav', url: '/sounds/musica/exit.wav', fallback: 'shutdown' },
  { id: 'musica-default', label: 'Musica Default.wav', url: '/sounds/musica/default.wav', fallback: 'ding' },
  { id: 'musica-critical', label: 'Musica Critical Stop.wav', url: '/sounds/musica/critical.wav', fallback: 'chord' },
  { id: 'musica-exclamation', label: 'Musica Exclamation.wav', url: '/sounds/musica/exclamation.wav', fallback: 'chord' },
  { id: 'musica-asterisk', label: 'Musica Asterisk.wav', url: '/sounds/musica/asterisk.wav', fallback: 'ding' },
  { id: 'musica-open', label: 'Musica Open.wav', url: '/sounds/musica/open.wav', fallback: 'chimes' },
  { id: 'musica-menu', label: 'Musica Menu Command.wav', url: '/sounds/musica/menu.wav', fallback: 'click' },
  // Robotz Sound Scheme
  { id: 'robotz-start', label: 'Robotz Windows Start.wav', url: '/sounds/robotz/start.wav', fallback: 'startup' },
  { id: 'robotz-exit', label: 'Robotz Windows Exit.wav', url: '/sounds/robotz/exit.wav', fallback: 'shutdown' },
  { id: 'robotz-default', label: 'Robotz Default.wav', url: '/sounds/robotz/default.wav', fallback: 'ding' },
  { id: 'robotz-critical', label: 'Robotz Critical Stop.wav', url: '/sounds/robotz/critical.wav', fallback: 'chord' },
  { id: 'robotz-exclamation', label: 'Robotz Exclamation.wav', url: '/sounds/robotz/exclamation.wav', fallback: 'chord' },
  { id: 'robotz-asterisk', label: 'Robotz Asterisk.wav', url: '/sounds/robotz/asterisk.wav', fallback: 'ding' },
  { id: 'robotz-open', label: 'Robotz Open.wav', url: '/sounds/robotz/open.wav', fallback: 'chimes' },
  { id: 'robotz-menu', label: 'Robotz Menu Command.wav', url: '/sounds/robotz/menu.wav', fallback: 'click' },
  // Jungle Sound Scheme
  { id: 'jungle-start', label: 'Jungle Windows Start.wav', url: '/sounds/jungle/start.wav', fallback: 'startup' },
  { id: 'jungle-exit', label: 'Jungle Windows Exit.wav', url: '/sounds/jungle/exit.wav', fallback: 'shutdown' },
  { id: 'jungle-default', label: 'Jungle Default.wav', url: '/sounds/jungle/default.wav', fallback: 'ding' },
  { id: 'jungle-critical', label: 'Jungle Critical Stop.wav', url: '/sounds/jungle/critical.wav', fallback: 'chord' },
  { id: 'jungle-exclamation', label: 'Jungle Exclamation.wav', url: '/sounds/jungle/exclamation.wav', fallback: 'chord' },
  { id: 'jungle-asterisk', label: 'Jungle Asterisk.wav', url: '/sounds/jungle/asterisk.wav', fallback: 'ding' },
  { id: 'jungle-open', label: 'Jungle Open.wav', url: '/sounds/jungle/open.wav', fallback: 'chimes' },
  { id: 'jungle-menu', label: 'Jungle Menu Command.wav', url: '/sounds/jungle/menu.wav', fallback: 'click' },
]

function buildPresetEvents(prefix: SoundSchemePresetId): SoundEventMap {
  return {
    startup: `${prefix}-start`,
    shutdown: `${prefix}-exit`,
    defaultBeep: `${prefix}-default`,
    criticalStop: `${prefix}-critical`,
    exclamation: `${prefix}-exclamation`,
    asterisk: `${prefix}-asterisk`,
    programNotify: `${prefix}-open`,
    menuCommand: `${prefix}-menu`,
  }
}

export const DEFAULT_SOUND_EVENTS: SoundEventMap = {
  startup: 'startup',
  shutdown: 'shutdown',
  defaultBeep: 'ding',
  criticalStop: 'chord',
  exclamation: 'chord',
  asterisk: 'ding',
  programNotify: 'chimes',
  menuCommand: 'click',
}

export const SILENT_SOUND_EVENTS: SoundEventMap = {
  startup: 'none',
  shutdown: 'none',
  defaultBeep: 'none',
  criticalStop: 'none',
  exclamation: 'none',
  asterisk: 'none',
  programNotify: 'none',
  menuCommand: 'none',
}

export const SCHEME_SOUND_EVENTS: Record<SoundSchemeId, SoundEventMap> = {
  'windows-default': DEFAULT_SOUND_EVENTS,
  'no-sounds': SILENT_SOUND_EVENTS,
  utopia: buildPresetEvents('utopia'),
  musica: buildPresetEvents('musica'),
  robotz: buildPresetEvents('robotz'),
  jungle: buildPresetEvents('jungle'),
}

const VALID_SCHEMES = new Set<SoundSchemeId>([
  'windows-default',
  'no-sounds',
  'utopia',
  'musica',
  'robotz',
  'jungle',
])

const CLIP_BY_ID = new Map<SoundClipId, SoundClipMeta>(
  SOUND_CLIP_CATALOG.map((clip) => [clip.id, clip]),
)

const VALID_CLIPS = new Set<SoundClipId | 'none'>([
  'none',
  ...SOUND_CLIP_CATALOG.map((clip) => clip.id),
])

const STORAGE_KEY = 'w95.audio.v1'

const DEFAULT_SETTINGS: AudioSettings = {
  volume: 70,
  muted: false,
  scheme: 'windows-default',
  events: { ...DEFAULT_SOUND_EVENTS },
}

let currentSettings: AudioSettings = loadSettings()
const listeners = new Set<() => void>()
let audioCtx: AudioContext | null = null
const bufferCache = new Map<SoundClipId, Promise<AudioBuffer | null>>()
let activePreviewSource: AudioBufferSourceNode | null = null

function sanitizeEvents(raw: unknown, fallback: SoundEventMap): SoundEventMap {
  const result: SoundEventMap = { ...fallback }
  if (!raw || typeof raw !== 'object') return result
  const record = raw as Partial<Record<SystemSoundEventId, unknown>>
  for (const key of Object.keys(DEFAULT_SOUND_EVENTS) as SystemSoundEventId[]) {
    const val = record[key]
    if (typeof val === 'string' && VALID_CLIPS.has(val as SoundClipId | 'none')) {
      result[key] = val as SoundClipId | 'none'
    }
  }
  return result
}

function loadSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<AudioSettings>
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
        : DEFAULT_SETTINGS.volume
    const muted = typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted
    const scheme: SoundSchemeId =
      typeof parsed.scheme === 'string' && VALID_SCHEMES.has(parsed.scheme as SoundSchemeId)
        ? (parsed.scheme as SoundSchemeId)
        : 'windows-default'
    const fallbackEvents = SCHEME_SOUND_EVENTS[scheme]
    const events = sanitizeEvents(parsed.events, fallbackEvents)
    return { volume, muted, scheme, events }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function saveSettings(next: AudioSettings): void {
  currentSettings = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore storage quota / private mode errors
  }
  listeners.forEach((fn) => fn())
}

export function getAudioSettings(): AudioSettings {
  return currentSettings
}

export function setAudioVolume(volume: number): void {
  const clamped = Math.max(0, Math.min(100, Math.round(volume)))
  saveSettings({
    ...currentSettings,
    volume: clamped,
    muted: clamped === 0 ? true : currentSettings.muted,
  })
}

export function setAudioMuted(muted: boolean): void {
  saveSettings({ ...currentSettings, muted })
}

export function setSoundSchemeAndEvents(
  scheme: SoundSchemeId,
  events: SoundEventMap,
): void {
  saveSettings({
    ...currentSettings,
    scheme,
    events: { ...events },
  })
}

function subscribeAudioSettings(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getAudioSettingsSnapshot(): AudioSettings {
  return currentSettings
}

export function useAudioSettings(): AudioSettings {
  return useSyncExternalStore(subscribeAudioSettings, getAudioSettingsSnapshot)
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function playTone(
  ctx: AudioContext,
  masterGain: GainNode,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  peak = 0.25,
): void {
  const now = ctx.currentTime + startOffset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, now)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  osc.connect(gain)
  gain.connect(masterGain)
  osc.start(now)
  osc.stop(now + duration + 0.02)
}

function synthesizeEffect(effect: SoundEffect): void {
  if (currentSettings.muted || currentSettings.volume <= 0) return
  const ctx = getAudioContext()
  if (!ctx) return

  const master = ctx.createGain()
  master.gain.value = (currentSettings.volume / 100) * 0.45
  master.connect(ctx.destination)

  switch (effect) {
    case 'startup': {
      const notes: [number, number, number, OscillatorType, number][] = [
        [311.13, 0.0, 1.3, 'triangle', 0.18],
        [466.16, 0.14, 1.2, 'sine', 0.16],
        [392.0, 0.3, 1.15, 'sine', 0.18],
        [523.25, 0.52, 1.35, 'triangle', 0.2],
        [622.25, 0.72, 1.45, 'sine', 0.18],
        [783.99, 0.92, 1.35, 'sine', 0.15],
      ]
      for (const [f, offset, dur, type, peak] of notes) {
        playTone(ctx, master, f, offset, dur, type, peak)
      }
      break
    }
    case 'shutdown': {
      const notes: [number, number, number][] = [
        [659.25, 0.0, 0.35],
        [523.25, 0.2, 0.35],
        [392.0, 0.4, 0.45],
        [329.63, 0.62, 0.65],
      ]
      for (const [f, offset, dur] of notes) {
        playTone(ctx, master, f, offset, dur, 'triangle', 0.22)
      }
      break
    }
    case 'ding': {
      playTone(ctx, master, 880, 0, 0.32, 'sine', 0.28)
      playTone(ctx, master, 1318.5, 0.01, 0.22, 'triangle', 0.14)
      break
    }
    case 'chord': {
      playTone(ctx, master, 220, 0, 0.38, 'sawtooth', 0.14)
      playTone(ctx, master, 277.18, 0, 0.38, 'triangle', 0.18)
      playTone(ctx, master, 329.63, 0, 0.4, 'sine', 0.18)
      break
    }
    case 'chimes': {
      playTone(ctx, master, 783.99, 0, 0.28, 'sine', 0.2)
      playTone(ctx, master, 1046.5, 0.12, 0.42, 'sine', 0.22)
      break
    }
    case 'click': {
      playTone(ctx, master, 640, 0, 0.04, 'square', 0.08)
      break
    }
  }
}

const EFFECT_TO_EVENT: Record<SoundEffect, SystemSoundEventId> = {
  startup: 'startup',
  shutdown: 'shutdown',
  ding: 'defaultBeep',
  chord: 'criticalStop',
  chimes: 'programNotify',
  click: 'menuCommand',
}

function loadAudioBuffer(ctx: AudioContext, clipId: SoundClipId): Promise<AudioBuffer | null> {
  const existing = bufferCache.get(clipId)
  if (existing) return existing

  const meta = CLIP_BY_ID.get(clipId)
  if (!meta) return Promise.resolve(null)

  const promise = fetch(meta.url)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.arrayBuffer()
    })
    .then((data) => ctx.decodeAudioData(data))
    .catch(() => {
      bufferCache.delete(clipId)
      return null
    })

  bufferCache.set(clipId, promise)
  return promise
}

function playClip(clipId: SoundClipId, isPreview = false): void {
  if (currentSettings.muted || currentSettings.volume <= 0) return
  const ctx = getAudioContext()
  if (!ctx) return

  const meta = CLIP_BY_ID.get(clipId)

  void loadAudioBuffer(ctx, clipId).then((buffer) => {
    if (currentSettings.muted || currentSettings.volume <= 0) return
    if (!buffer) {
      synthesizeEffect(meta?.fallback ?? 'ding')
      return
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    if (isPreview && activePreviewSource) {
      try {
        activePreviewSource.stop()
      } catch {
        // already stopped
      }
      activePreviewSource = null
    }

    const source = ctx.createBufferSource()
    const master = ctx.createGain()
    source.buffer = buffer
    master.gain.value = (currentSettings.volume / 100) * 0.78
    source.connect(master)
    master.connect(ctx.destination)

    if (isPreview) {
      activePreviewSource = source
      source.onended = () => {
        if (activePreviewSource === source) {
          activePreviewSource = null
        }
      }
    }

    source.start(0)
  })
}

export function playSound(effect: SoundEffect): void {
  if (currentSettings.scheme === 'no-sounds') return
  const mappedEvent = EFFECT_TO_EVENT[effect]
  const resolved = currentSettings.events[mappedEvent]
  if (resolved === 'none') return
  playClip(resolved, false)
}

export function previewSound(clipId: SoundClipId | 'none'): void {
  if (clipId === 'none') return
  playClip(clipId, true)
}
