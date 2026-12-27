/**
 * The box the noises come out of: oscillators and one second of hiss.
 *
 * Made on the spot like the other pity games - the repo's audio is pruned to
 * a catalogue, and these are blips anyway. What to play is ./sound; how a
 * note is shaped is here.
 *
 * The context starts on the first gesture; browsers keep anything earlier
 * suspended and silent, with no error to say why.
 */
export interface Note {
  type: OscillatorType
  from: number
  to?: number
  length: number
  level: number
  delay?: number
  /** Lowpass, in hertz. */
  cutoff?: number
  /** Seconds to fade in: a pad swells, a blip does not. */
  attack?: number
  /** Cents off pitch, for two that beat against each other. */
  detune?: number
}

export interface Synth {
  tone(note: Note): void
  hiss(frequency: number, q: number, length: number, level: number, delay?: number): void
  /** A sound that keeps going, at a level that can be moved. Made silent. */
  hold(build: (c: AudioContext, out: GainNode) => AudioScheduledSourceNode[]): Held
  /** How much of the top end gets through, in hertz: under water, not much. */
  muffle(cutoff: number): void
  unlock(): void
  setMuted(muted: boolean): void
  dispose(): void
}

export interface Held {
  level(to: number): void
}

const VOLUME = 0.5
/** A lowpass up here lets everything through. */
export const OPEN = 16_000
const SILENT: Synth = {
  tone() {},
  hiss() {},
  hold: () => ({ level() {} }),
  muffle() {},
  unlock() {},
  setMuted() {},
  dispose() {},
}

export function makeSynth(): Synth {
  const Context =
    typeof window === 'undefined'
      ? undefined
      : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  if (!Context) return SILENT

  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let water: BiquadFilterNode | null = null
  let noise: AudioBuffer | null = null
  let muted = false

  const ready = () => (ctx?.state === 'running' && master ? { c: ctx, master } : null)

  return {
    unlock() {
      if (!ctx) {
        ctx = new Context()
        master = ctx.createGain()
        master.gain.value = muted ? 0 : VOLUME
        water = ctx.createBiquadFilter()
        water.type = 'lowpass'
        water.frequency.value = OPEN
        master.connect(water).connect(ctx.destination)
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      if (ctx.state !== 'running') void ctx.resume()
    },
    setMuted(m) {
      muted = m
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : VOLUME, ctx.currentTime, 0.02)
    },
    tone({ type, from, to = from, length, level, delay = 0, cutoff, attack = 0.006, detune = 0 }) {
      const on = ready()
      if (!on) return
      const { c } = on
      const t = c.currentTime + delay
      const o = c.createOscillator()
      o.type = type
      o.detune.value = detune
      o.frequency.setValueAtTime(from, t)
      o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length)
      const g = c.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(level, t + attack)
      g.gain.exponentialRampToValueAtTime(0.0001, t + length)
      let tail: AudioNode = o
      if (cutoff) {
        const f = c.createBiquadFilter()
        f.type = 'lowpass'
        f.frequency.value = cutoff
        tail = o.connect(f)
      }
      tail.connect(g).connect(on.master)
      o.start(t)
      o.stop(t + length + 0.02)
    },
    hiss(frequency, q, length, level, delay = 0) {
      const on = ready()
      if (!on || !noise) return
      const { c } = on
      const t = c.currentTime + delay
      const src = c.createBufferSource()
      src.buffer = noise
      src.loop = true
      const band = c.createBiquadFilter()
      band.type = 'bandpass'
      band.Q.value = q
      band.frequency.setValueAtTime(frequency, t)
      band.frequency.exponentialRampToValueAtTime(Math.max(40, frequency * 0.25), t + length)
      const g = c.createGain()
      g.gain.setValueAtTime(level, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + length)
      src.connect(band).connect(g).connect(on.master)
      src.start(t, Math.random() * 0.5)
      src.stop(t + length + 0.05)
    },
    hold(build) {
      let gain: GainNode | null = null
      let last = 0
      return {
        level(to) {
          // Built the first time it is wanted, by when the context is awake.
          const on = to > 0 || gain ? ready() : null
          if (!on) return
          if (!gain) {
            gain = on.c.createGain()
            gain.gain.value = 0
            gain.connect(on.master)
            for (const node of build(on.c, gain)) node.start()
          }
          if (to === last) return
          last = to
          gain.gain.setTargetAtTime(to, on.c.currentTime, 0.05)
        },
      }
    },
    muffle(cutoff) {
      if (water && ctx) water.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.25)
    },
    dispose() {
      // Closing it stops everything still held.
      void ctx?.close()
      ctx = null
      master = null
      water = null
    },
  }
}

/** Looped noise through a lowpass that breathes: the sea against a pier. */
export function surf(c: AudioContext, out: GainNode): AudioScheduledSourceNode[] {
  const buffer = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buffer
  src.loop = true
  const low = c.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 420
  const swell = c.createOscillator()
  swell.frequency.value = 0.13
  const depth = c.createGain()
  depth.gain.value = 260
  swell.connect(depth).connect(low.frequency)
  src.connect(low).connect(out)
  return [src, swell]
}

/** Two saws a hair apart through a narrow gap: a line about to go. */
export function creak(c: AudioContext, out: GainNode): AudioScheduledSourceNode[] {
  const band = c.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 900
  band.Q.value = 5
  band.connect(out)
  return [83, 89].map(hz => {
    const osc = c.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = hz
    osc.connect(band)
    return osc
  })
}
