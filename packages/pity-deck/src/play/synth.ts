/**
 * The box the noises come out of: oscillators and one second of hiss.
 *
 * Made on the spot like the other Pity games - the repo's audio is pruned to a
 * catalogue, and these are blips anyway. What to play is ./sound and ./music.
 *
 * The context starts on the first press; browsers keep anything earlier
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
  unlock(): void
  setMuted(muted: boolean): void
  dispose(): void
}

const VOLUME = 0.5
const SILENT: Synth = { tone() {}, hiss() {}, unlock() {}, setMuted() {}, dispose() {} }

export const hz = (semitones: number) => 110 * 2 ** (semitones / 12)

export function makeSynth(): Synth {
  const Context =
    typeof window === 'undefined'
      ? undefined
      : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)
  if (!Context) return SILENT

  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let noise: AudioBuffer | null = null
  let muted = false

  const ready = () => (ctx?.state === 'running' && master ? { c: ctx, master } : null)

  return {
    unlock() {
      if (!ctx) {
        ctx = new Context()
        master = ctx.createGain()
        master.gain.value = muted ? 0 : VOLUME
        master.connect(ctx.destination)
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
    dispose() {
      void ctx?.close()
      ctx = null
      master = null
    },
  }
}
