/**
 * The instrument: notes, hisses and one engine, made on the spot like the other
 * Pity games'. What anything should sound like is ./sound and ./music; this
 * only knows how to make a noise at a time.
 */
export type Synth = {
  context: AudioContext
  master: GainNode
  /** Music goes through here, so that it can duck and be turned off alone. */
  band: GainNode
  tone(note: { type: OscillatorType; from: number; to?: number; long: number; level: number; when?: number; cutoff?: number; swell?: number; detune?: number; out?: AudioNode }): void
  hiss(noise: { frequency: number; to?: number; q?: number; long: number; level: number; when?: number; out?: AudioNode }): void
}

const LOUD = 0.5

export function createSynth(): Synth | null {
  const Context =
    typeof window === 'undefined'
      ? undefined
      : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  if (!Context) return null
  const context = new Context()
  const master = context.createGain()
  master.gain.value = LOUD
  const limit = context.createDynamicsCompressor()
  limit.threshold.value = -15
  limit.ratio.value = 7
  master.connect(limit).connect(context.destination)
  const band = context.createGain()
  band.gain.value = 0.75
  band.connect(master)

  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1

  const envelope = (level: number, start: number, long: number, swell: number, out: AudioNode) => {
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + swell)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long)
    gain.connect(out)
    return gain
  }

  return {
    context,
    master,
    band,
    tone({ type, from, to = from, long, level, when = context.currentTime, cutoff, swell = 0.006, detune = 0, out = master }) {
      const voice = context.createOscillator()
      voice.type = type
      voice.detune.value = detune
      voice.frequency.setValueAtTime(from, when)
      voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), when + long)
      let last: AudioNode = voice
      if (cutoff) {
        const low = context.createBiquadFilter()
        low.type = 'lowpass'
        low.frequency.setValueAtTime(cutoff, when)
        last = voice.connect(low)
      }
      last.connect(envelope(level, when, long, swell, out))
      voice.start(when)
      voice.stop(when + long + 0.03)
    },
    hiss({ frequency, to = frequency, q = 0.8, long, level, when = context.currentTime, out = master }) {
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      filter.frequency.setValueAtTime(frequency, when)
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), when + long)
      source.connect(filter).connect(envelope(level, when, long, 0.004, out))
      source.start(when, Math.random() * 0.5)
      source.stop(when + long + 0.05)
    },
  }
}

export const setLoud = (synth: Synth, on: boolean): void =>
  void synth.master.gain.setTargetAtTime(on ? LOUD : 0, synth.context.currentTime, 0.04)

/** Two saws a hair apart through a lowpass: an engine, at whatever effort it is told. */
export function createEngine({ context, master }: Synth) {
  const gain = context.createGain()
  gain.gain.value = 0
  const low = context.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 300
  const voices = [0, 9, -1200].map((detune) => {
    const voice = context.createOscillator()
    voice.type = 'sawtooth'
    voice.detune.value = detune
    voice.connect(low)
    voice.start()
    return voice
  })
  low.connect(gain).connect(master)
  return {
    set(speed: number, effort: number, on: boolean) {
      const now = context.currentTime
      // Five gears, so the note climbs and drops the way everybody hums it.
      const gears = Math.min(4.99, speed / 13)
      const within = gears - Math.floor(gears)
      const pitch = 52 + Math.floor(gears) * 9 + within * 42 + effort * 14
      for (const voice of voices) voice.frequency.setTargetAtTime(pitch, now, 0.05)
      low.frequency.setTargetAtTime(240 + within * 380 + effort * 900, now, 0.06)
      gain.gain.setTargetAtTime(on ? 0.03 + effort * 0.02 : 0, now, 0.08)
    },
  }
}
