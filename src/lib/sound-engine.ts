import { useEffect, useState } from 'react'

export type SoundEffect = 'startup' | 'shutdown' | 'ding' | 'chord' | 'chimes' | 'click'

export type AudioSettings = {
  volume: number // 0..100
  muted: boolean
}

const STORAGE_KEY = 'w95.audio.v1'

const DEFAULT_SETTINGS: AudioSettings = {
  volume: 70,
  muted: false,
}

let currentSettings: AudioSettings = loadSettings()
const listeners = new Set<() => void>()
let audioCtx: AudioContext | null = null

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
    return { volume, muted }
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
  saveSettings({ ...currentSettings, volume: clamped, muted: clamped === 0 ? true : currentSettings.muted })
}

export function setAudioMuted(muted: boolean): void {
  saveSettings({ ...currentSettings, muted })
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

export function playSound(effect: SoundEffect): void {
  if (currentSettings.muted || currentSettings.volume <= 0) return
  const ctx = getAudioContext()
  if (!ctx) return

  const master = ctx.createGain()
  master.gain.value = (currentSettings.volume / 100) * 0.45
  master.connect(ctx.destination)

  switch (effect) {
    case 'startup': {
      // Warm nostalgic Eno-inspired ambient chord swell
      const notes: [number, number, number, OscillatorType, number][] = [
        [311.13, 0.0, 1.3, 'triangle', 0.18], // Eb4
        [466.16, 0.14, 1.2, 'sine', 0.16], // Bb4
        [392.0, 0.3, 1.15, 'sine', 0.18], // G4
        [523.25, 0.52, 1.35, 'triangle', 0.2], // C5
        [622.25, 0.72, 1.45, 'sine', 0.18], // Eb5
        [783.99, 0.92, 1.35, 'sine', 0.15], // G5
      ]
      for (const [f, offset, dur, type, peak] of notes) {
        playTone(ctx, master, f, offset, dur, type, peak)
      }
      break
    }
    case 'shutdown': {
      const notes: [number, number, number][] = [
        [659.25, 0.0, 0.35], // E5
        [523.25, 0.2, 0.35], // C5
        [392.0, 0.4, 0.45], // G4
        [329.63, 0.62, 0.65], // E4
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
