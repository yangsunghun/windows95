import { getAudioSettings } from '../../lib/sound-engine'

let cardAudioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  const settings = getAudioSettings()
  if (settings.muted || settings.volume <= 0 || settings.scheme === 'no-sounds') {
    return null
  }
  if (typeof window === 'undefined') return null
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  if (!cardAudioCtx) {
    cardAudioCtx = new Ctx()
  }
  if (cardAudioCtx.state === 'suspended') {
    void cardAudioCtx.resume().catch(() => {})
  }
  return cardAudioCtx
}

function getMasterGain(ctx: AudioContext): GainNode {
  const settings = getAudioSettings()
  const master = ctx.createGain()
  master.gain.value = (settings.volume / 100) * 0.35
  master.connect(ctx.destination)
  return master
}

/** Crisp paper-flick noise burst (for drawing or flipping a card). */
export function playCardFlip(): void {
  const ctx = getCtx()
  if (!ctx) return
  const master = getMasterGain(ctx)
  const now = ctx.currentTime

  const duration = 0.045
  const sampleCount = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < sampleCount; i++) {
    const env = Math.sin((i / sampleCount) * Math.PI)
    data[i] = (Math.random() * 2 - 1) * env * 0.55
  }

  const src = ctx.createBufferSource()
  src.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(2200, now)
  filter.Q.setValueAtTime(1.4, now)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.35, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(master)
  src.start(now)
}

/** Soft crisp card placement snap on tableau. */
export function playCardPlace(): void {
  const ctx = getCtx()
  if (!ctx) return
  const master = getMasterGain(ctx)
  const now = ctx.currentTime

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(210, now)
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.045)
  gain.gain.setValueAtTime(0.28, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)

  osc.connect(gain)
  gain.connect(master)
  osc.start(now)
  osc.stop(now + 0.055)
}

/** Subtle ascending chime when stacking onto a foundation pile (scales gently with rank 1..13). */
export function playFoundationPlace(rank: number): void {
  const ctx = getCtx()
  if (!ctx) return
  const master = getMasterGain(ctx)
  const now = ctx.currentTime

  const semitone = Math.max(0, Math.min(12, rank - 1))
  const freq = 440 * Math.pow(2, semitone / 12)

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, now)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.22, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14)

  osc.connect(gain)
  gain.connect(master)
  osc.start(now)
  osc.stop(now + 0.16)
}

/** Rapid 5-card riffle on new deal. */
export function playCardShuffle(): void {
  const ctx = getCtx()
  if (!ctx) return
  const master = getMasterGain(ctx)
  const baseNow = ctx.currentTime

  for (let n = 0; n < 5; n++) {
    const start = baseNow + n * 0.032
    const duration = 0.025
    const sampleCount = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount) * 0.45
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1600 + n * 240, start)
    filter.Q.setValueAtTime(1.8, start)

    src.connect(filter)
    filter.connect(master)
    src.start(start)
  }
}

/** Classic celebratory arpeggio when completing all 4 foundations. */
export function playVictoryFanfare(): void {
  const ctx = getCtx()
  if (!ctx) return
  const master = getMasterGain(ctx)
  const notes: Array<[number, number, number]> = [
    [523.25, 0.0, 0.16],
    [659.25, 0.1, 0.16],
    [783.99, 0.2, 0.16],
    [1046.5, 0.3, 0.45],
  ]

  for (const [freq, offset, dur] of notes) {
    const now = ctx.currentTime + offset
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    osc.connect(gain)
    gain.connect(master)
    osc.start(now)
    osc.stop(now + dur + 0.02)
  }
}
