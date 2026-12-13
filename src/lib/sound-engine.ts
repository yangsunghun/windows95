import { useEffect, useState } from 'react'

export type SoundEffect = 'startup' | 'shutdown' | 'ding' | 'chord' | 'chimes' | 'click'

export type SoundSchemeId = 'windows-default' | 'no-sounds'

export type SystemSoundEventId =
  | 'startup'
  | 'shutdown'
  | 'defaultBeep'
  | 'criticalStop'
  | 'exclamation'
  | 'asterisk'
  | 'programNotify'
  | 'menuCommand'

export type SoundEventMap = Record<SystemSoundEventId, SoundEffect | 'none'>

export type AudioSettings = {
  volume: number // 0..100
  muted: boolean
  scheme: SoundSchemeId
  events: SoundEventMap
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

const VALID_EFFECTS = new Set<SoundEffect | 'none'>([
  'none',
  'startup',
  'shutdown',
  'ding',
  'chord',
  'chimes',
  'click',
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
const bufferCache = new Map<SoundEffect, Promise<AudioBuffer | null>>()
let activePreviewSource: AudioBufferSourceNode | null = null

const SOUND_URLS: Record<SoundEffect, string> = {
  startup: '/sounds/the-microsoft-sound.wav',
  shutdown: '/sounds/tada.wav',
  ding: '/sounds/ding.wav',
  chord: '/sounds/chord.wav',
  chimes: '/sounds/chimes.wav',
  click: '/sounds/start.wav',
}

function sanitizeEvents(raw: unknown, fallback: SoundEventMap): SoundEventMap {
  const result: SoundEventMap = { ...fallback }
  if (!raw || typeof raw !== 'object') return result
  const record = raw as Partial<Record<SystemSoundEventId, unknown>>
  for (const key of Object.keys(DEFAULT_SOUND_EVENTS) as SystemSoundEventId[]) {
    const val = record[key]
    if (typeof val === 'string' && VALID_EFFECTS.has(val as SoundEffect | 'none')) {
      result[key] = val as SoundEffect | 'none'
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
      parsed.scheme === 'no-sounds' ? 'no-sounds' : 'windows-default'
    const fallbackEvents =
      scheme === 'no-sounds' ? SILENT_SOUND_EVENTS : DEFAULT_SOUND_EVENTS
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

export function useAudioSettings(): AudioSettings {
  const [settings, setSettings] = useState<AudioSettings>(currentSettings)

  useEffect(() => {
    const sync = () => setSettings(currentSettings)
    listeners.add(sync)
    return () => {
      listeners.delete(sync)
    }
  }, [])

  return settings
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

function loadAudioBuffer(ctx: AudioContext, effect: SoundEffect): Promise<AudioBuffer | null> {
  const existing = bufferCache.get(effect)
  if (existing) return existing

  const promise = fetch(SOUND_URLS[effect])
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.arrayBuffer()
    })
    .then((data) => ctx.decodeAudioData(data))
    .catch(() => {
      bufferCache.delete(effect)
      return null
    })

  bufferCache.set(effect, promise)
  return promise
}

function playEffect(effect: SoundEffect, isPreview = false): void {
  if (currentSettings.muted || currentSettings.volume <= 0) return
  const ctx = getAudioContext()
  if (!ctx) return

  void loadAudioBuffer(ctx, effect).then((buffer) => {
    if (currentSettings.muted || currentSettings.volume <= 0) return
    if (!buffer) {
      synthesizeEffect(effect)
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
  playEffect(resolved, false)
}

export function previewSound(effect: SoundEffect | 'none'): void {
  if (effect === 'none') return
  playEffect(effect, true)
}
