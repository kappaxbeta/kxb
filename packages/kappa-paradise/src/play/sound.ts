import type { Cue } from '../village'
import { createSynth, setLoud, type Synth } from './synth'

/**
 * What the village sounds like.
 *
 * Small, round and quiet: a pop for a seed, a rustle and three plinks for a
 * shaken tree, a knock for a chair set down. And a tune that is hardly one -
 * a few slow notes from one scale, never the same twice - because a village
 * with no sound at all feels like a screenshot.
 */
const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25]
/** The dance line, as places in the scale, two to a beat. Nothing where it rests. */
const RIFF = [1, 0, 3, 4, 5, 0, 4, 0, 6, 0, 5, 4, 3, 0, 2, 0]
/** Beats a second, the same as the dancers in ../scene/critter. */
const BEATS = 2

export class Sound {
  private synth: Synth | null = null
  private on = true
  private tune = 0
  private last = 3
  private bar = 0
  private half = 0

  /** Browsers want a finger on the page before they make a noise. Call from one. */
  wake(): void {
    if (!this.synth) {
      this.synth = createSynth()
      if (this.synth) setLoud(this.synth, this.on)
    }
    void this.synth?.context.resume()
  }

  set(on: boolean): void {
    this.on = on
    if (this.synth) setLoud(this.synth, on)
  }

  /** A slow note now and then. Quieter and lower at night. */
  hum(seconds: number, night: number): void {
    const synth = this.synth
    if (!synth || !this.on || synth.context.state !== 'running') return
    this.tune -= seconds
    if (this.tune > 0) return
    this.tune = 1.1 + Math.random() * 2.2
    // A step or two from the last one, so it wanders and never jumps.
    this.last = Math.max(0, Math.min(SCALE.length - 1, this.last + Math.floor(Math.random() * 5) - 2))
    const note = SCALE[this.last] * (night > 0.5 ? 0.5 : 1)
    synth.tone({ type: 'sine', from: note, long: 1.6, level: 0.05, swell: 0.02 })
    synth.tone({ type: 'triangle', from: note * 2, long: 0.5, level: 0.018, swell: 0.01 })
    if (Math.random() < 0.3) synth.tone({ type: 'sine', from: note * 1.5, long: 1.4, level: 0.03, swell: 0.03, when: synth.context.currentTime + 0.28 })
  }

  /**
   * The tune for dancing to: a drum on every beat, a tick between, and a
   * bouncing line over the top. It keeps the time the dancers keep.
   */
  groove(seconds: number): void {
    const synth = this.synth
    if (!synth || !this.on || synth.context.state !== 'running') return
    this.bar += seconds * BEATS * 2
    while (this.half < Math.floor(this.bar)) {
      this.half += 1
      const [step, now] = [this.half % 16, synth.context.currentTime]
      if (step % 2 === 0) synth.tone({ type: 'sine', from: 150, to: 50, long: 0.16, level: 0.3 })
      else synth.hiss({ frequency: 7000, q: 1.5, long: 0.04, level: 0.05 })
      if (step % 4 === 2) synth.hiss({ frequency: 1900, q: 0.7, long: 0.1, level: 0.1 })
      const note = RIFF[step]
      if (note) synth.tone({ type: 'triangle', from: SCALE[note - 1] * 2, long: 0.16, level: 0.11, when: now + 0.005 })
      if (step % 8 === 0) synth.tone({ type: 'square', from: SCALE[step === 0 ? 0 : 3] / 2, long: 0.3, level: 0.06, cutoff: 500 })
    }
  }

  step(): void {
    this.synth?.hiss({ frequency: 900 + Math.random() * 300, q: 1.2, long: 0.07, level: 0.035 })
  }

  tap(): void {
    this.synth?.tone({ type: 'sine', from: 620, to: 760, long: 0.07, level: 0.08 })
  }

  talk(): void {
    const synth = this.synth
    if (!synth) return
    const now = synth.context.currentTime
    for (let n = 0; n < 4; n += 1) synth.tone({ type: 'triangle', from: 380 + Math.random() * 260, long: 0.07, level: 0.06, when: now + n * 0.075 })
  }

  play(cue: Cue): void {
    const synth = this.synth
    if (!synth) return
    const now = synth.context.currentTime
    switch (cue.type) {
      case 'planted':
        synth.tone({ type: 'sine', from: 300, to: 640, long: 0.16, level: 0.16 })
        synth.hiss({ frequency: 500, to: 1400, long: 0.14, level: 0.06 })
        break
      case 'shook':
        synth.hiss({ frequency: 2400, to: 1200, q: 0.6, long: 0.42, level: 0.14 })
        for (let n = 0; n < cue.fruit; n += 1) synth.tone({ type: 'sine', from: 520 + n * 130, to: 480 + n * 130, long: 0.16, level: 0.14, when: now + 0.22 + n * 0.09 })
        break
      case 'placed':
        synth.tone({ type: 'triangle', from: 170, to: 95, long: 0.14, level: 0.22 })
        synth.hiss({ frequency: 700, long: 0.08, level: 0.07 })
        break
      case 'picked':
        synth.tone({ type: 'sine', from: 520, to: 880, long: 0.12, level: 0.13 })
        break
      case 'pose':
        synth.tone({ type: 'sine', from: cue.pose === 'up' ? 330 : 440, to: cue.pose === 'up' ? 440 : 300, long: 0.18, level: 0.09 })
        break
      case 'door':
        synth.tone({ type: 'triangle', from: 392, long: 0.14, level: 0.13 })
        synth.tone({ type: 'triangle', from: cue.into === 'village' ? 330 : 523, long: 0.22, level: 0.13, when: now + 0.13 })
        break
      case 'trade':
        synth.tone({ type: 'square', from: 988, long: 0.07, level: 0.05, cutoff: 3000 })
        synth.tone({ type: 'square', from: 1319, long: 0.2, level: 0.05, cutoff: 3000, when: now + 0.07 })
        break
      case 'gift':
        for (const [n, note] of [523, 659, 784, 1047].entries()) synth.tone({ type: 'triangle', from: note, long: 0.22, level: 0.12, when: now + n * 0.09 })
        break
      case 'no':
        synth.tone({ type: 'triangle', from: 220, to: 180, long: 0.16, level: 0.12 })
        break
    }
  }

  close(): void {
    void this.synth?.context.close()
    this.synth = null
  }
}
