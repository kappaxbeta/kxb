/**
 * The instrument: tones and hisses, each at a place in the stereo field.
 *
 * Oscillators on the spot, like the other Pity games - the repo's audio is
 * pruned to a catalogue, and these are blips. What a shot or a death should
 * sound like is ./sound's business; this only knows how to make a noise.
 */

/** Where a noise comes from: -1 left to 1 right, and how loud from here. */
export type Place = { pan: number; near: number }
export const HERE: Place = { pan: 0, near: 1 }

export type Synth = {
  context: AudioContext
  master: GainNode
  tone(type: OscillatorType, from: number, to: number, long: number, level: number, at?: Place, delay?: number): void
  hiss(frequency: number, q: number, long: number, level: number, at?: Place, delay?: number): void
  /** The note this many semitones above A3. */
  note(semitones: number): number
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
  // Six guns at once would clip; this leans on them instead.
  const limit = context.createDynamicsCompressor()
  limit.threshold.value = -14
  limit.ratio.value = 8
  master.connect(limit).connect(context.destination)

  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const data = noise.getChannelData(0)
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1

  const out = (level: number, long: number, start: number, at: Place): GainNode => {
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * at.near), start + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long)
    const pan = context.createStereoPanner?.()
    if (pan) {
      pan.pan.value = at.pan
      gain.connect(pan).connect(master)
    } else gain.connect(master)
    return gain
  }

  return {
    context,
    master,
    note: (semitones) => 220 * 2 ** (semitones / 12),
    tone(type, from, to, long, level, at = HERE, delay = 0) {
      if (at.near < 0.02) return
      const start = context.currentTime + delay
      const voice = context.createOscillator()
      voice.type = type
      voice.frequency.setValueAtTime(from, start)
      voice.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + long)
      voice.connect(out(level, long, start, at))
      voice.start(start)
      voice.stop(start + long + 0.02)
    },
    hiss(frequency, q, long, level, at = HERE, delay = 0) {
      if (at.near < 0.02) return
      const start = context.currentTime + delay
      const source = context.createBufferSource()
      source.buffer = noise
      const band = context.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = frequency
      band.Q.value = q
      source.connect(band).connect(out(level, long, start, at))
      source.start(start, Math.random() * 0.4, long + 0.05)
    },
  }
}

export function setLoud(synth: Synth, on: boolean): void {
  synth.master.gain.setTargetAtTime(on ? LOUD : 0, synth.context.currentTime, 0.04)
}
