import type { GameEvent } from './game'

/**
 * Synth noises for an invasion, made from oscillators on the spot like the
 * other pity games - the repo's audio is pruned to a catalogue, and these are
 * blips anyway.
 *
 * The music is the march: every step the formation takes plays the next
 * note of a slow minor arpeggio on a filtered saw, so the tune is exactly as
 * fast as the aliens are, and the last one standing is a sprint. Over it:
 * zaps for your cannon, a crunch per alien, a wavering whine while the prism
 * crosses, a bubble pop, a long fall for a lost ship and then the pity
 * "wah-wah", and a bright climb when a wave is beaten.
 *
 * The context starts on the first gesture; browsers keep anything earlier
 * suspended and silent with no error to say why.
 */

export interface Sound {
  play(e: GameEvent): void
  unlock(): void
  setMuted(muted: boolean): void
  /** Stop anything still sounding: the prism's whine, mostly. */
  hush(): void
  dispose(): void
}

const SILENT: Sound = { play() {}, unlock() {}, setMuted() {}, hush() {}, dispose() {} }

const hz = (semitones: number) => 110 * 2 ** (semitones / 12)

/** The march: A minor, climbing and falling. Not anybody's famous four notes. */
const MARCH = [0, 7, 12, 15, 19, 15, 12, 7]

export function makeSound(): Sound {
  const Context =
    typeof window === 'undefined'
      ? undefined
      : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  if (!Context) return SILENT

  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let noise: AudioBuffer | null = null
  let whine: { osc: OscillatorNode; lfo: OscillatorNode; gain: GainNode } | null = null
  let muted = false

  const ready = () => {
    if (!ctx) {
      ctx = new Context()
      master = ctx.createGain()
      master.gain.value = muted ? 0 : 0.5
      master.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    return ctx.state === 'running' ? ctx : null
  }

  function tone(type: OscillatorType, from: number, to: number, length: number, level: number, delay = 0, cutoff = 0) {
    const c = ready()
    if (!c || !master) return
    const t = c.currentTime + delay
    const o = c.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(from, t)
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(level, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    if (cutoff) {
      const f = c.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = cutoff
      o.connect(f).connect(g).connect(master)
    } else o.connect(g).connect(master)
    o.start(t)
    o.stop(t + length + 0.02)
  }

  function hiss(frequency: number, q: number, length: number, level: number, delay = 0) {
    const c = ready()
    if (!c || !master || !noise) return
    const t = c.currentTime + delay
    const src = c.createBufferSource()
    src.buffer = noise
    const band = c.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.setValueAtTime(frequency, t)
    band.frequency.exponentialRampToValueAtTime(Math.max(40, frequency * 0.25), t + length)
    band.Q.value = q
    const g = c.createGain()
    g.gain.setValueAtTime(level, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    src.connect(band).connect(g).connect(master)
    src.start(t, Math.random() * 0.3, length + 0.05)
  }

  const stopWhine = () => {
    if (!whine || !ctx) return
    const t = ctx.currentTime
    whine.gain.gain.setTargetAtTime(0.0001, t, 0.05)
    whine.osc.stop(t + 0.3)
    whine.lfo.stop(t + 0.3)
    whine = null
  }

  const startWhine = () => {
    const c = ready()
    if (!c || !master || whine) return
    const osc = c.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = 660
    const lfo = c.createOscillator()
    lfo.frequency.value = 7
    const depth = c.createGain()
    depth.gain.value = 140
    lfo.connect(depth).connect(osc.frequency)
    const gain = c.createGain()
    gain.gain.value = 0.0001
    gain.gain.setTargetAtTime(0.035, c.currentTime, 0.1)
    osc.connect(gain).connect(master)
    osc.start()
    lfo.start()
    whine = { osc, lfo, gain }
  }

  return {
    unlock() {
      ready()
      void ctx?.resume()
    },
    setMuted(m) {
      muted = m
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02)
    },
    hush: stopWhine,
    play(e) {
      switch (e.type) {
        case 'fire':
          tone('square', 1400, 260, 0.1, 0.045)
          if (e.spread) tone('square', 1900, 380, 0.1, 0.025, 0.01)
          break
        case 'kill':
          hiss(2400, 1.2, 0.16, 0.18)
          tone('triangle', e.kind === 'jelly' ? 880 : e.kind === 'eye' ? 660 : 520, 120, 0.14, 0.08)
          break
        case 'step': {
          // Brighter and shorter as the block thins: the tune speeds up on its own.
          const n = MARCH[e.beat % MARCH.length]
          const urgency = 1 - e.alive / 45
          tone('sawtooth', hz(n - 12), hz(n - 12) * 0.98, 0.16 - urgency * 0.08, 0.07, 0, 700 + urgency * 1800)
          break
        }
        case 'drop':
          tone('sine', 220, 120, 0.06, 0.02)
          break
        case 'chip':
          hiss(3200, 2, 0.05, 0.06)
          break
        case 'clash':
          tone('sine', 2200, 3000, 0.08, 0.04)
          break
        case 'prism-in':
          startWhine()
          break
        case 'prism-out':
          stopWhine()
          break
        case 'prism-hit':
          stopWhine()
          hiss(1800, 0.8, 0.5, 0.25)
          ;[0, 4, 7, 11, 12, 16].forEach((s, i) => tone('triangle', hz(s + 24), hz(s + 24), 0.14, 0.07, i * 0.05))
          break
        case 'pop':
          tone('sine', 500, 1800, 0.12, 0.12)
          break
        case 'lost':
          stopWhine()
          hiss(1200, 0.6, 1.1, 0.35)
          tone('sawtooth', 300, 40, 1, 0.08, 0, 1200)
          // Then the pity: two sad notes, "wah-wah".
          tone('triangle', hz(10), hz(9), 0.32, 0.08, 0.75, 1400)
          tone('triangle', hz(8), hz(4), 0.6, 0.08, 1.1, 1400)
          break
        case 'cleared':
          stopWhine()
          ;[0, 4, 7, 11, 14, 19, 23, 24].forEach((s, i) => tone('square', hz(s + 12), hz(s + 12), 0.12, 0.04, i * 0.06, 3000))
          hiss(600, 0.5, 1.4, 0.12, 0.2)
          break
        case 'spare':
          ;[12, 19, 24].forEach((s, i) => tone('sine', hz(s + 12), hz(s + 12), 0.25, 0.08, i * 0.09))
          break
        case 'over':
          ;[7, 3, 0, -5].forEach((s, i) => tone('triangle', hz(s), hz(s), 0.35, 0.08, i * 0.28, 1200))
          break
      }
    },
    dispose() {
      stopWhine()
      void ctx?.close()
      ctx = null
    },
  }
}
