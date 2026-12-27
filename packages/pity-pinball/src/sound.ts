import type { Cue } from './session'

/**
 * A pinball machine's noises, synthesised on the spot, and a hyperwave pad
 * under them.
 *
 * Pity golf's kit, retuned for a machine: the flipper coil is a thump and a
 * click, bumpers are bright square-wave pops, slings a snapped twang, a lit
 * letter a blip that climbs with the word, the sun a held chord, HYPERWAVE an
 * arpeggio that will not stop for a second, a drain a long falling whistle,
 * and pity the same sad "wah-wah" every pity game has. The repo's audio is
 * pruned to a catalogue (and these are blips), so nothing is a file.
 *
 * The context starts on the first gesture; browsers keep anything earlier
 * silent with no error to say why.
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
    gain.gain.exponentialRampToValueAtTime(level, start + 0.006)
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
    source.start(start, (seed % 100) / 400, length + 0.05)
  }

  // The pad: a soft Am9 of detuned saws, breathing through a low-pass.
  const pad = context.createGain()
  pad.gain.value = 0
  const padFilter = context.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = 650
  padFilter.Q.value = 3
  const breath = context.createOscillator()
  breath.frequency.value = 0.09
  const breathDepth = context.createGain()
  breathDepth.gain.value = 420
  breath.connect(breathDepth).connect(padFilter.frequency)
  breath.start()
  padFilter.connect(pad).connect(master)
  const voices = [0, 3, 7, 14].flatMap((semitones) =>
    [-7, 7].map((cents) => {
      const voice = context.createOscillator()
      voice.type = 'sawtooth'
      voice.frequency.value = NOTE(semitones - 12)
      voice.detune.value = cents
      const level = context.createGain()
      level.gain.value = 0.045
      voice.connect(level).connect(padFilter)
      voice.start()
      return voice
    }),
  )
  pad.gain.setTargetAtTime(0.3, context.currentTime, 2.5)

  let lastKnock = 0
  let letterStep = 0

  return {
    cue({ name, strength }) {
      const now = context.currentTime
      switch (name) {
        case 'flip':
          hiss(1800, 1.2, 0.03, 0.5)
          tone('sine', 140, 60, 0.09, 0.4)
          return
        case 'pull':
          hiss(500, 2, 0.4, 0.12)
          return
        case 'launch':
          hiss(2400, 1, 0.06, 0.5)
          tone('triangle', 120 + strength * 200, 60, 0.18, 0.35)
          return
        case 'knock':
          if (now - lastKnock < 0.035 || strength < 1.2) return
          lastKnock = now
          tone('triangle', 200 + Math.min(strength, 30) * 8, 120, 0.08, Math.min(0.35, strength * 0.025))
          return
        case 'bumper':
          tone('square', 520, 1400, 0.09, 0.15)
          tone('sine', 1040, 2600, 0.14, 0.1, 0.015)
          hiss(3000, 3, 0.05, 0.25)
          return
        case 'sling':
          tone('sawtooth', 300, 900, 0.07, 0.12)
          hiss(1200, 4, 0.06, 0.35)
          return
        case 'target':
          letterStep = (letterStep + 1) % 8
          tone('square', NOTE(12 + [0, 2, 4, 7, 9, 12, 14, 16][letterStep]), NOTE(12), 0.16, 0.1)
          return
        case 'word':
          ;[0, 4, 7, 12, 16].forEach((semitones, index) =>
            tone('square', NOTE(semitones + 12), NOTE(semitones + 12), 0.18, 0.09, index * 0.06),
          )
          return
        case 'rollover':
          tone('sine', NOTE(19), NOTE(24), 0.15, 0.14)
          return
        case 'lanes':
          ;[0, 7, 12, 19].forEach((semitones, index) => tone('triangle', NOTE(semitones), NOTE(semitones), 0.3, 0.14, index * 0.07))
          return
        case 'sun':
          ;[0, 4, 7].forEach((semitones) => tone('triangle', NOTE(semitones + 7), NOTE(semitones + 7), 1.1, 0.08))
          return
        case 'eject':
          hiss(900, 1.5, 0.08, 0.5)
          tone('sine', 300, 90, 0.15, 0.3)
          return
        case 'hyperwave':
          for (let index = 0; index < 16; index += 1) {
            const semitones = [0, 3, 7, 10, 12, 15, 19, 22][index % 8] + (index >= 8 ? 12 : 0)
            tone('sawtooth', NOTE(semitones), NOTE(semitones), 0.16, 0.07, index * 0.065)
          }
          return
        case 'kickback':
          hiss(700, 1, 0.12, 0.6)
          tone('square', 90, 400, 0.2, 0.2)
          return
        case 'drain':
          tone('sine', 900, 45, 1.3, 0.3)
          tone('sine', 906, 47, 1.3, 0.14)
          tone('triangle', NOTE(3), NOTE(2), 0.32, 0.18, 1.0)
          tone('triangle', NOTE(1), NOTE(-2), 0.55, 0.18, 1.34)
          return
        case 'save':
          ;[12, 7, 12, 19].forEach((semitones, index) => tone('square', NOTE(semitones), NOTE(semitones), 0.12, 0.09, index * 0.08))
          return
        case 'extra':
          ;[0, 4, 7, 11, 12, 16, 19].forEach((semitones, index) =>
            tone('triangle', NOTE(semitones + 12), NOTE(semitones + 12), 0.4, 0.12, index * 0.07),
          )
          return
        case 'over':
          ;[0, 3, 7, 10, 14].forEach((semitones) => tone('sawtooth', NOTE(semitones - 12), NOTE(semitones - 12), 2.6, 0.05))
          return
        case 'nudge':
          hiss(200, 0.7, 0.25, 0.7)
          tone('sine', 70, 40, 0.3, 0.4)
          return
      }
    },

    setMuted(muted) {
      master.gain.setTargetAtTime(muted ? 0 : 0.55, context.currentTime, 0.05)
    },

    close() {
      voices.forEach((voice) => voice.stop())
      breath.stop()
      void context.close()
    },
  }
}
