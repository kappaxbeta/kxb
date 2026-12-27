import type { Cue } from './session'

/**
 * Synth noises for a hologram tower, and a pulse under them.
 *
 * Oscillators on the spot, like the other pity games - the repo's audio is
 * pruned to a catalogue, and these are blips. A jump is a square chirp up, a
 * ring cleared is a bright blip, a throw a low thud, a fall a long descending
 * zap; the prism shimmers, the crown is an arpeggio, and pity is the same sad
 * little "wah-wah" the golf hole does.
 *
 * Under it all, quietly, a minor-ninth pad and a slow sixteenth-note bass
 * pulse through a breathing filter: hyperwave is vaporwave with a pulse.
 * `setMuted` silences everything.
 *
 * The context starts on the first gesture; browsers keep anything earlier
 * suspended and silent with no error to say why.
 */

export type Sounds = {
  cue(cue: Cue): void
  setMuted(muted: boolean): void
  close(): void
}

const NOTE = (semitones: number) => 220 * 2 ** (semitones / 12)

export function createSounds(): Sounds | null {
  const Context =
    typeof window === 'undefined'
      ? undefined
      : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  if (!Context) return null

  const context = new Context()
  const master = context.createGain()
  master.gain.value = 0.55
  master.connect(context.destination)

  const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate)
  const data = noise.getChannelData(0)
  let seed = 4421
  for (let index = 0; index < data.length; index += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    data[index] = (seed / 0x7fffffff) * 2 - 1
  }

  function tone(type: OscillatorType, from: number, to: number, length: number, level: number, delay = 0) {
    const start = context.currentTime + delay
    const oscillator = context.createOscillator()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(from, start)
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length)
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(level, start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    oscillator.connect(gain).connect(master)
    oscillator.start(start)
    oscillator.stop(start + length + 0.02)
  }

  function hiss(frequency: number, q: number, length: number, level: number, delay = 0) {
    const start = context.currentTime + delay
    const source = context.createBufferSource()
    source.buffer = noise
    const band = context.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = frequency
    band.Q.value = q
    const gain = context.createGain()
    gain.gain.setValueAtTime(level, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    source.connect(band).connect(gain).connect(master)
    source.start(start, Math.random() * 0.3, length + 0.05)
  }

  // The pad: A minor nine, detuned saws through a slow low-pass.
  const pad = context.createGain()
  pad.gain.value = 0
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 650
  filter.Q.value = 3
  const breath = context.createOscillator()
  breath.frequency.value = 0.09
  const depth = context.createGain()
  depth.gain.value = 320
  breath.connect(depth).connect(filter.frequency)
  breath.start()
  filter.connect(pad).connect(master)
  const voices = [0, 3, 7, 14].flatMap((semitones) =>
    [-7, 7].map((cents) => {
      const voice = context.createOscillator()
      voice.type = 'sawtooth'
      voice.frequency.value = NOTE(semitones - 12)
      voice.detune.value = cents
      const level = context.createGain()
      level.gain.value = 0.045
      voice.connect(level).connect(filter)
      voice.start()
      return voice
    }),
  )
  pad.gain.setTargetAtTime(0.3, context.currentTime, 2.5)

  // The pulse: a sixteenth-note bass on A, scheduled a little ahead.
  const BEAT = 60 / 104 / 4
  let nextPulse = context.currentTime + 0.5
  let step = 0
  const pulse = window.setInterval(() => {
    while (nextPulse < context.currentTime + 0.2) {
      const accent = step % 4 === 0
      const root = step % 32 < 16 ? -24 : -19
      tone('square', NOTE(root), NOTE(root) * 0.98, BEAT * 0.8, accent ? 0.06 : 0.025, nextPulse - context.currentTime)
      nextPulse += BEAT
      step += 1
    }
  }, 60)

  return {
    cue(cue) {
      if (cue === 'jump') {
        tone('square', 300, 760, 0.14, 0.12)
      } else if (cue === 'land') {
        tone('triangle', 160, 90, 0.07, 0.15)
      } else if (cue === 'over') {
        tone('square', NOTE(19), NOTE(24), 0.09, 0.1)
        tone('sine', NOTE(31), NOTE(31), 0.12, 0.08, 0.06)
      } else if (cue === 'throw') {
        tone('sine', 110, 45, 0.25, 0.35)
        hiss(300, 1.2, 0.15, 0.25)
      } else if (cue === 'fall') {
        tone('sawtooth', 880, 60, 0.9, 0.16)
        hiss(2400, 1, 0.4, 0.35)
      } else if (cue === 'smash') {
        hiss(3200, 2, 0.18, 0.5)
        tone('square', 1200, 300, 0.15, 0.12)
      } else if (cue === 'prism') {
        ;[0, 7, 12, 16, 19, 24].forEach((semitones, index) =>
          tone('sine', NOTE(semitones + 12), NOTE(semitones + 12), 0.4, 0.1, index * 0.05),
        )
      } else if (cue === 'pity') {
        tone('triangle', NOTE(3), NOTE(2), 0.32, 0.2)
        tone('triangle', NOTE(1), NOTE(-2), 0.55, 0.2, 0.34)
      } else if (cue === 'gimme') {
        hiss(600, 0.8, 1.2, 0.2)
        tone('sine', 220, 880, 2.2, 0.12)
      } else if (cue === 'clear') {
        ;[0, 3, 7, 10, 12, 15, 19, 24].forEach((semitones, index) =>
          tone('triangle', NOTE(semitones + 12), NOTE(semitones + 12), 0.45, 0.14, index * 0.08),
        )
      } else if (cue === 'done') {
        ;[0, 3, 7, 10, 14].forEach((semitones) => tone('sawtooth', NOTE(semitones), NOTE(semitones), 2.4, 0.06))
      }
    },

    setMuted(muted) {
      master.gain.setTargetAtTime(muted ? 0 : 0.55, context.currentTime, 0.05)
    },

    close() {
      window.clearInterval(pulse)
      voices.forEach((voice) => voice.stop())
      breath.stop()
      void context.close()
    },
  }
}
