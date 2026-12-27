/**
 * The arcade, synthesised: no files to fetch.
 *
 * A blip per shard that alternates two notes so a corridor sounds like
 * running; a sweep for a prism; a rising run for each glitch picked; a
 * collapsing, crackling slide for being caught; and the sad trombone the
 * whole pity series shares when the mercy kicks in.
 *
 * The context is only made on the first gesture, which is when a browser
 * allows one; until then every call is a no-op.
 */
export interface Sound {
  unlock(): void
  setMuted(muted: boolean): void
  pick(): void
  prism(): void
  unpick(chain: number): void
  caught(): void
  pity(): void
  clear(): void
  go(): void
  life(): void
  dispose(): void
}

export function makeSound(): Sound {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let noise: AudioBuffer | null = null
  let muted = false
  let lastPick = 0
  let flip = false

  const unlock = () => {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume()
      return
    }
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.5
    master.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
  }

  const tone = (freq: number, at: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) => {
    if (!ctx || !master) return
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, at)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(vol, at + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    o.connect(g).connect(master)
    o.start(at)
    o.stop(at + dur + 0.05)
  }

  const crackle = (at: number, dur: number, vol: number) => {
    if (!ctx || !master || !noise) return
    const src = ctx.createBufferSource()
    src.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'highpass'
    band.frequency.value = 1400
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    src.connect(band).connect(g).connect(master)
    src.start(at, Math.random() * 0.5, dur)
  }

  const now = () => (ctx ? ctx.currentTime : 0)

  return {
    unlock,
    setMuted(m) {
      muted = m
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.05)
    },
    pick() {
      if (!ctx) return
      const t = now()
      if (t - lastPick < 0.04) return
      lastPick = t
      flip = !flip
      tone(flip ? 988 : 740, t, 0.05, 'square', 0.035)
    },
    prism() {
      const t = now()
      tone(220, t, 0.4, 'sawtooth', 0.08, 1320)
      ;[1047, 1319, 1568].forEach((f, i) => tone(f, t + 0.08 + i * 0.05, 0.2, 'triangle', 0.06))
    },
    unpick(chain) {
      const t = now()
      const base = 392 * 2 ** (chain / 4)
      ;[1, 1.25, 1.5, 2].forEach((m, i) => tone(base * m, t + i * 0.045, 0.14, 'triangle', 0.12))
    },
    caught() {
      const t = now()
      crackle(t, 0.5, 0.25)
      tone(660, t, 1.0, 'square', 0.07, 60)
      tone(670, t, 1.0, 'sawtooth', 0.04, 55)
    },
    pity() {
      const t = now() + 1.1
      ;[311, 294, 277].forEach((f, i) => tone(f, t + i * 0.32, 0.3, 'sawtooth', 0.07))
      tone(262, t + 0.96, 0.9, 'sawtooth', 0.07, 233)
    },
    clear() {
      const t = now()
      ;[523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.07, 0.3, 'triangle', 0.12))
    },
    go() {
      const t = now()
      tone(784, t, 0.09, 'square', 0.05)
      tone(1175, t + 0.1, 0.16, 'square', 0.05)
    },
    life() {
      const t = now() + 0.6
      ;[880, 1109, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.18, 'triangle', 0.1))
    },
    dispose() {
      void ctx?.close()
      ctx = null
    },
  }
}
