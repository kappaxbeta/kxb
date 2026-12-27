/**
 * The noise of a bowling alley, synthesised: no files to fetch.
 *
 * Three sounds. A roll - low filtered noise whose loudness follows the ball's
 * speed. A clack per contact - a short burst of band-passed noise with a
 * hollow knock under it, which is roughly what maple on maple is. And two
 * little tunes: a rising rainbow arpeggio for a strike, and the sad trombone
 * for a gutter ball, because it is called pity bowling.
 *
 * The context is only made on the first gesture, which is when a browser
 * allows one; until then every call is a no-op.
 */
export interface Sound {
  unlock(): void
  setMuted(muted: boolean): void
  roll(speed: number): void
  clack(power: number): void
  strike(): void
  pity(): void
  dispose(): void
}

export function makeSound(): Sound {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let rollGain: GainNode | null = null
  let noise: AudioBuffer | null = null
  let muted = false
  let lastClack = 0

  const unlock = () => {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume()
      return
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.6
    master.connect(ctx.destination)

    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    const low = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 180
    rollGain = ctx.createGain()
    rollGain.gain.value = 0
    src.connect(low).connect(rollGain).connect(master)
    src.start()
  }

  const tone = (freq: number, at: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) => {
    if (!ctx || !master) return
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, at)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(vol, at + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    o.connect(g).connect(master)
    o.start(at)
    o.stop(at + dur + 0.05)
  }

  return {
    unlock,
    setMuted(m) {
      muted = m
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.6, ctx.currentTime, 0.05)
    },
    roll(speed) {
      if (!ctx || !rollGain) return
      rollGain.gain.setTargetAtTime(Math.min(speed / 4, 1) * 0.5, ctx.currentTime, 0.08)
    },
    clack(power) {
      if (!ctx || !master || !noise) return
      const now = ctx.currentTime
      // A strike is forty contacts in half a second; a dozen voices is plenty.
      if (now - lastClack < 0.03) return
      lastClack = now
      const vol = Math.min(power / 3, 1) * 0.7 + 0.05
      const src = ctx.createBufferSource()
      src.buffer = noise
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = 1800 + Math.random() * 1600
      band.Q.value = 3
      const g = ctx.createGain()
      g.gain.setValueAtTime(vol, now)
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
      src.connect(band).connect(g).connect(master)
      src.start(now, Math.random() * 0.5, 0.15)
      tone(420 + Math.random() * 200, now, 0.09, 'triangle', vol * 0.6)
    },
    strike() {
      if (!ctx) return
      const now = ctx.currentTime + 0.05
      ;[523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, now + i * 0.07, 0.35, 'triangle', 0.22))
    },
    pity() {
      if (!ctx) return
      const now = ctx.currentTime + 0.1
      ;[311, 294, 277].forEach((f, i) => tone(f, now + i * 0.32, 0.3, 'sawtooth', 0.09))
      tone(262, now + 0.96, 0.9, 'sawtooth', 0.09, 233)
    },
    dispose() {
      void ctx?.close()
      ctx = null
    },
  }
}
