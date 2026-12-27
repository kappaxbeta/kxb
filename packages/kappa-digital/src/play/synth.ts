/** The instrument: notes and hisses, made on the spot. What anything should sound like is ./sound and ./music. */
export interface Note {
  type: OscillatorType
  from: number
  to?: number
  long: number
  level: number
  when?: number
  cutoff?: number
  swell?: number
  detune?: number
  /** Goes through the big empty shopping centre. */
  far?: boolean
  band?: boolean
}
export interface Synth {
  context: AudioContext
  master: GainNode
  tone(note: Note): void
  /** How far from round the tape is, from 0 to 1. */
  woozy(much: number): void
  hiss(noise: { frequency: number; to?: number; q?: number; long: number; level: number; when?: number }): void
}
export const LOUD = 0.55

export function createSynth(): Synth | null {
  const Context = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  if (!Context) return null
  const context = new Context()
  const master = context.createGain()
  master.gain.value = LOUD
  const limit = context.createDynamicsCompressor()
  limit.threshold.value = -16
  limit.ratio.value = 6
  master.connect(limit).connect(context.destination)

  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1

  // A room nobody has been in for a while: three seconds of noise, dying away.
  const hall = context.createConvolver()
  const tail = context.createBuffer(2, context.sampleRate * 3, context.sampleRate)
  for (const side of [0, 1]) {
    const samples = tail.getChannelData(side)
    for (let index = 0; index < samples.length; index += 1) samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length) ** 3
  }
  hall.buffer = tail
  const send = context.createGain()
  send.gain.value = 0.5
  send.connect(hall).connect(master)
  // The band is on a tape, and the tape is not quite round.
  const band = context.createDelay(0.1)
  band.delayTime.value = 0.02
  const wow = context.createOscillator()
  wow.frequency.value = 0.45
  const sway = context.createGain()
  sway.gain.value = 0.0022
  wow.connect(sway).connect(band.delayTime)
  wow.start()
  band.connect(master)
  band.connect(send)

  const envelope = (level: number, start: number, long: number, swell: number) => {
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + swell)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long)
    return gain
  }
  return {
    context,
    master,
    woozy(much) {
      sway.gain.setTargetAtTime(0.0022 + much * 0.011, context.currentTime, 0.4)
    },
    tone({ type, from, to = from, long, level, when = context.currentTime, cutoff, swell = 0.006, detune = 0, far = false, band: onTape = false }) {
      const voice = context.createOscillator()
      voice.type = type
      voice.detune.value = detune
      voice.frequency.setValueAtTime(from, when)
      voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), when + long)
      let last: AudioNode = voice
      if (cutoff) {
        const low = context.createBiquadFilter()
        low.type = 'lowpass'
        low.frequency.value = cutoff
        last = voice.connect(low)
      }
      const shaped = last.connect(envelope(level, when, long, swell))
      shaped.connect(onTape ? band : master)
      if (far) shaped.connect(send)
      voice.start(when)
      voice.stop(when + long + 0.05)
    },
    hiss({ frequency, to = frequency, q = 0.8, long, level, when = context.currentTime }) {
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      filter.frequency.setValueAtTime(frequency, when)
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), when + long)
      source.connect(filter).connect(envelope(level, when, long, 0.004)).connect(master)
      source.start(when, Math.random() * 0.5)
      source.stop(when + long + 0.05)
    },
  }
}
