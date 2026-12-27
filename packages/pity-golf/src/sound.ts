import type { Hit } from './physics'
import type { Cue } from './session'

/**
 * Synth noises for a neon course, and a sunset pad under them.
 *
 * All made from oscillators on the spot, like pity-bowling's lane: the
 * repo's audio is pruned to a catalogue, and these are blips anyway. A putt
 * is a click and a thump; walls bonk, posts zap, windmills clank; the cup is
 * a rattle and a major-seventh arpeggio; the void is a long falling whistle;
 * pity is a sad little "wah-wah".
 *
 * Under it all, quietly, a detuned chord through a slow-breathing filter -
 * the vaporwave elevator. `mute` silences everything.
 *
 * The context starts on the first gesture; browsers keep anything earlier
 * suspended and silent with no error to say why.
 */

export type Sounds = {
  hits(hits: Hit[]): void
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
  master.gain.value = 0.6
  master.connect(context.destination)

  const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate)
  const data = noise.getChannelData(0)
  let seed = 9871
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

  // The pad: a soft Fmaj7 of detuned saws, breathing through a low-pass.
  const pad = context.createGain()
  pad.gain.value = 0
  const padFilter = context.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = 700
  padFilter.Q.value = 2
  const breath = context.createOscillator()
  breath.frequency.value = 0.07
  const breathDepth = context.createGain()
  breathDepth.gain.value = 380
  breath.connect(breathDepth).connect(padFilter.frequency)
  breath.start()
  padFilter.connect(pad).connect(master)
  const voices = [-4, 0, 3, 7].flatMap((semitones) =>
    [-6, 6].map((cents) => {
      const voice = context.createOscillator()
      voice.type = 'sawtooth'
      voice.frequency.value = NOTE(semitones - 12)
      voice.detune.value = cents
      const level = context.createGain()
      level.gain.value = 0.05
      voice.connect(level).connect(padFilter)
      voice.start()
      return voice
    }),
  )
  pad.gain.setTargetAtTime(0.32, context.currentTime, 2.5)

  let lastHit = 0

  return {
    hits(hits) {
      const now = context.currentTime
      for (const hit of hits) {
        if (now - lastHit < 0.03) return
        if (hit.kind === 'wall' && hit.strength > 0.12) {
          const loud = Math.min(0.5, hit.strength * 0.12)
          tone('triangle', 260 + hit.strength * 30, 140, 0.12, loud)
          lastHit = now
        } else if (hit.kind === 'bumper') {
          tone('square', 700, 1700, 0.12, 0.18)
          tone('sine', 1400, 2800, 0.18, 0.12, 0.02)
          lastHit = now
        } else if (hit.kind === 'spinner') {
          hiss(900, 4, 0.1, 0.5)
          tone('square', 180, 90, 0.1, 0.15)
          lastHit = now
        } else if (hit.kind === 'pad') {
          tone('sine', 300, 1300, 0.28, 0.18)
          lastHit = now
        } else if (hit.kind === 'lip') {
          hiss(3200, 6, 0.05, 0.25)
          lastHit = now
        }
      }
    },

    cue(cue) {
      if (cue === 'putt') {
        hiss(2600, 1.5, 0.04, 0.6)
        tone('sine', 190, 80, 0.12, 0.45)
      } else if (cue === 'sunk') {
        hiss(1800, 3, 0.06, 0.4)
        hiss(1500, 3, 0.06, 0.3, 0.07)
        ;[0, 4, 7, 11, 12, 16].forEach((semitones, index) =>
          tone('triangle', NOTE(semitones + 12), NOTE(semitones + 12), 0.5, 0.16, 0.12 + index * 0.08),
        )
      } else if (cue === 'fall') {
        tone('sine', 900, 50, 1.1, 0.3)
        tone('sine', 905, 52, 1.1, 0.15)
      } else if (cue === 'pity') {
        tone('triangle', NOTE(3), NOTE(2), 0.32, 0.2)
        tone('triangle', NOTE(1), NOTE(-2), 0.55, 0.2, 0.34)
      } else if (cue === 'gimme') {
        hiss(600, 0.8, 0.9, 0.25)
        tone('sine', 220, 660, 1.2, 0.12)
      } else if (cue === 'hole') {
        tone('sine', NOTE(19), NOTE(19), 0.6, 0.08)
        tone('sine', NOTE(24), NOTE(24), 0.8, 0.06, 0.1)
      } else if (cue === 'done') {
        ;[0, 4, 7, 11, 14].forEach((semitones) => tone('sawtooth', NOTE(semitones), NOTE(semitones), 2.2, 0.06))
      }
    },

    setMuted(muted) {
      master.gain.setTargetAtTime(muted ? 0 : 0.6, context.currentTime, 0.05)
    },

    close() {
      voices.forEach((voice) => voice.stop())
      breath.stop()
      void context.close()
    },
  }
}
