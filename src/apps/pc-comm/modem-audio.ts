import { getAudioSettings } from '../../lib/sound-engine'

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '0': [941, 1336],
}

export type ModemAudioHandle = {
  stop: () => void
}

/**
 * Synthesizes an authentic 1997 33.6K dial-up modem handshake sequence
 * (dial tone -> DTMF access digits -> CED carrier -> V.34 training screech)
 * via Web Audio API, respecting the system master volume and mute settings.
 */
export function playModemHandshake(dialNumber: string, soundEnabled: boolean): ModemAudioHandle {
  const settings = getAudioSettings()
  if (!soundEnabled || settings.muted || settings.volume <= 0 || typeof window === 'undefined') {
    return { stop: () => {} }
  }

  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return { stop: () => {} }

  const ctx = new Ctx()
  const master = ctx.createGain()
  const vol = (settings.volume / 100) * 0.22
  master.gain.setValueAtTime(vol, ctx.currentTime)
  master.connect(ctx.destination)

  let stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    try {
      master.gain.setValueAtTime(0, ctx.currentTime)
      void ctx.close()
    } catch {
      // already closed
    }
  }

  const scheduleTone = (
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.25,
  ) => {
    const t0 = ctx.currentTime + start
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008)
    g.gain.setValueAtTime(gainPeak, Math.max(t0 + 0.01, t0 + dur - 0.01))
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(g)
    g.connect(master)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  }

  // 1. Dial tone (350Hz + 440Hz): 0.00s .. 0.42s
  scheduleTone(350, 0.0, 0.42, 'sine', 0.22)
  scheduleTone(440, 0.0, 0.42, 'sine', 0.22)

  // 2. DTMF digits (e.g. 0-1-4-1-0): 0.50s .. ~1.30s
  let cursor = 0.5
  for (const ch of dialNumber) {
    const pair = DTMF_FREQS[ch]
    if (pair) {
      scheduleTone(pair[0], cursor, 0.095, 'sine', 0.24)
      scheduleTone(pair[1], cursor, 0.095, 'sine', 0.24)
      cursor += 0.14
    }
  }

  // 3. Answer carrier tone (2100Hz CED + brief warble): cursor + 0.25s .. +1.05s
  const carrierStart = cursor + 0.22
  scheduleTone(2100, carrierStart, 0.55, 'sine', 0.26)
  scheduleTone(1200, carrierStart + 0.58, 0.14, 'square', 0.12)
  scheduleTone(2400, carrierStart + 0.72, 0.14, 'square', 0.12)

  // 4. V.34 / 33.6K handshake training screech & hiss (bandpass noise + FSK warble)
  const screechStart = carrierStart + 0.88
  const screechDur = 1.45

  // Filtered noise burst ("치지지직~ 끄르르륵~")
  const sampleCount = Math.floor(ctx.sampleRate * screechDur)
  const noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
  const channel = noiseBuffer.getChannelData(0)
  for (let i = 0; i < sampleCount; i++) {
    const t = i / ctx.sampleRate
    // Amplitude envelope with characteristic two-stage V.34 training pulse
    const mod = 0.55 + 0.45 * Math.sin(t * 58)
    channel[i] = (Math.random() * 2 - 1) * mod
  }
  const noiseSrc = ctx.createBufferSource()
  noiseSrc.buffer = noiseBuffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1650, ctx.currentTime + screechStart)
  filter.frequency.linearRampToValueAtTime(2200, ctx.currentTime + screechStart + 0.5)
  filter.frequency.linearRampToValueAtTime(1350, ctx.currentTime + screechStart + 1.0)
  filter.frequency.linearRampToValueAtTime(1900, ctx.currentTime + screechStart + screechDur)
  filter.Q.setValueAtTime(1.6, ctx.currentTime + screechStart)

  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(0.0001, ctx.currentTime + screechStart)
  noiseGain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + screechStart + 0.08)
  noiseGain.gain.setValueAtTime(0.28, ctx.currentTime + screechStart + screechDur - 0.15)
  noiseGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + screechStart + screechDur)

  noiseSrc.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(master)
  noiseSrc.start(ctx.currentTime + screechStart)
  noiseSrc.stop(ctx.currentTime + screechStart + screechDur + 0.05)

  // FSK training chirps layered over noise
  const chirpFreqs = [980, 1650, 1850, 1180, 2225, 1480, 2025, 1650]
  chirpFreqs.forEach((f, idx) => {
    scheduleTone(f, screechStart + idx * 0.14, 0.12, 'sawtooth', 0.1)
  })

  // 5. Final crisp connect tone
  const endTime = screechStart + screechDur + 0.08
  scheduleTone(1320, endTime, 0.08, 'sine', 0.2)
  scheduleTone(1760, endTime + 0.09, 0.14, 'sine', 0.22)

  window.setTimeout(() => {
    stop()
  }, Math.ceil((endTime + 0.4) * 1000))

  return { stop }
}
