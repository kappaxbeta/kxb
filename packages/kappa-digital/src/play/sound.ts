import { FUSE, RISE } from '../village'
import { hz, playMusic } from './music'
import { playTechno } from './techno'
import { createSynth, LOUD, type Synth } from './synth'

export type Noise = 'step' | 'jump' | 'again' | 'land' | 'splash' | 'plant' | 'pick' | 'shake' | 'put' | 'lift' | 'turn' | 'coin' | 'no' | 'door' | 'open' | 'close' | 'talk' | 'form' | 'bar' | 'eat' | 'rest' | 'post' | 'tear' | 'build' | 'duel' | 'card' | 'punch' | 'slam' | 'shield' | 'zap' | 'hype' | 'guilt' | 'grand' | 'lost'

const KEEP = 'kappa-digital:music'
const recall = (): boolean => {
  try {
    return window.localStorage.getItem(KEEP) !== 'off'
  } catch {
    return true
  }
}
/** Phones stop whatever else is playing for a page that makes a sound, unless the page says it does not mind company. Only Safari asks. */
function share(mixed: boolean): void {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } }
  if (audioSession) audioSession.type = mixed ? 'ambient' : 'auto'
}

/** What everything sounds like. Silent until somebody has touched the page, because browsers insist. */
export class Sound {
  on = true
  /** Off for whoever would rather hear their own. Everything else goes on making its noise. */
  music = recall()
  private synth: Synth | null = null
  private wooze = 0
  private playing: number | 'dark' | null = null
  private stop: (() => void) | null = null

  wake(): void {
    this.synth ??= createSynth()
    void this.synth?.context.resume()
    share(!this.music)
    if (this.synth && !this.stop) this.begin()
  }
  set(on: boolean): void {
    this.on = on
    this.synth?.master.gain.setTargetAtTime(on ? LOUD : 0, this.synth.context.currentTime, 0.05)
  }
  setMusic(on: boolean): void {
    this.music = on
    try {
      window.localStorage.setItem(KEEP, on ? 'on' : 'off')
    } catch {
      // Then it is asked again next time.
    }
    share(!on)
    this.begin()
  }
  private begin(): void {
    this.stop?.()
    const which = this.playing
    this.stop = !this.synth ? null : !this.music || which === 'dark' ? () => {} : which === null ? playMusic(this.synth) : playTechno(this.synth, which)
  }
  /** A fuse, a whistle, and then what everybody came for. */
  firework(): void {
    const { synth } = this
    if (!synth || !this.on) return
    const now = synth.context.currentTime
    for (let index = 0; index < 10; index += 1) synth.hiss({ frequency: 5200 + Math.random() * 2400, long: 0.07, level: 0.035, when: now + index * (FUSE / 10) })
    const up = now + FUSE
    synth.tone({ type: 'sine', from: 420, to: 1500, long: RISE, level: 0.045, when: up })
    synth.hiss({ frequency: 900, to: 3600, q: 0.8, long: RISE, level: 0.05, when: up })
    const boom = up + RISE
    synth.tone({ type: 'sine', from: 130, to: 34, long: 0.7, level: 0.4, when: boom, far: true })
    synth.hiss({ frequency: 700, to: 160, q: 0.4, long: 0.6, level: 0.24, when: boom })
    for (let index = 0; index < 16; index += 1) synth.hiss({ frequency: 3800 + Math.random() * 4200, long: 0.04, level: 0.03 * Math.random() + 0.01, when: boom + 0.3 + Math.random() * 1.4 })
  }
  woozy(much: number): void {
    if (Math.abs(much - this.wooze) < 0.04) return
    this.wooze = much
    this.synth?.woozy(much)
  }
  /** Which music belongs to where somebody is: the village's, one of the club's records, or only the dark. */
  room(which: number | 'dark' | null): void {
    if (which === this.playing || !this.synth) return
    this.playing = which
    this.begin()
  }
  /** A flower's own note, as somebody brushes past it. */
  hum(note: number): void {
    this.synth?.tone({ type: 'sine', from: hz(note + 12), long: 1.7, level: 0.09, swell: 0.02, far: true })
    this.synth?.tone({ type: 'triangle', from: hz(note + 24), long: 0.8, level: 0.02, swell: 0.01, far: true })
  }

  play(noise: Noise): void {
    const { synth } = this
    if (!synth || !this.on) return
    const now = synth.context.currentTime
    const run = (notes: number[], gap: number, level = 0.07, type: OscillatorType = 'triangle') => notes.forEach((note, index) => synth.tone({ type, from: hz(note), long: 0.32, level, when: now + index * gap, far: true }))
    switch (noise) {
      case 'step': return synth.hiss({ frequency: 900 + Math.random() * 500, q: 1.2, long: 0.05, level: 0.03 })
      case 'again': return synth.tone({ type: 'square', from: 390, to: 880, long: 0.18, level: 0.03, cutoff: 2600 })
      case 'jump': return synth.tone({ type: 'square', from: 220, to: 520, long: 0.16, level: 0.03, cutoff: 1800 })
      case 'land': return synth.hiss({ frequency: 420, to: 180, long: 0.1, level: 0.09 })
      case 'splash': return synth.hiss({ frequency: 1800, to: 300, q: 0.5, long: 0.6, level: 0.25 })
      case 'plant': return run([0, 7, 12], 0.07)
      case 'pick': return run([12, 19], 0.06)
      case 'shake': {
        synth.hiss({ frequency: 2600, to: 1200, long: 0.25, level: 0.09 })
        return run([12, 16, 19], 0.09)
      }
      case 'put': return synth.tone({ type: 'triangle', from: 190, to: 90, long: 0.16, level: 0.2 })
      case 'lift': return synth.tone({ type: 'triangle', from: 120, to: 300, long: 0.14, level: 0.14 })
      case 'turn': return synth.tone({ type: 'square', from: 420, long: 0.05, level: 0.025, cutoff: 2000 })
      case 'form': return synth.tone({ type: 'square', from: 300 + Math.random() * 60, long: 0.04, level: 0.018, cutoff: 1600 })
      case 'coin': return run([19, 24, 28], 0.06, 0.05, 'square')
      case 'no': return synth.tone({ type: 'square', from: 150, to: 110, long: 0.16, level: 0.05, cutoff: 700 })
      case 'door': {
        synth.hiss({ frequency: 300, to: 3200, q: 0.6, long: 0.4, level: 0.09 })
        return run([0, 4, 11], 0.05, 0.05)
      }
      case 'open': return run([7, 12], 0.04, 0.04)
      case 'close': return run([12, 7], 0.04, 0.035)
      case 'talk': return [0, 1, 2, 3, 4].forEach((index) => synth.tone({ type: 'square', from: 300 + Math.random() * 260, long: 0.05, level: 0.022, cutoff: 1500, when: now + index * 0.065 }))
      case 'bar': return run([0, 4, 7, 11, 14, 19], 0.1, 0.09)
      case 'eat': return run([4, 11, 16, 23], 0.05, 0.05, 'sine')
      case 'post': return run([7, 11, 14], 0.09, 0.06, 'sine')
      case 'tear': {
        // Paper, and then what was in it.
        for (const index of [0, 1, 2]) synth.hiss({ frequency: 3200 - index * 500, to: 5200, q: 0.9, long: 0.1, level: 0.08, when: now + index * 0.1 })
        return [12, 16, 19, 24].forEach((note, index) => synth.tone({ type: 'triangle', from: hz(note), long: 0.4, level: 0.07, when: now + 0.34 + index * 0.07, far: true }))
      }
      case 'build': {
        synth.tone({ type: 'triangle', from: 170, to: 80, long: 0.12, level: 0.2 })
        return synth.tone({ type: 'square', from: hz(12), long: 0.1, level: 0.03, when: now + 0.08, cutoff: 2600 })
      }
      case 'duel': {
        synth.hiss({ frequency: 500, to: 5200, q: 0.7, long: 0.5, level: 0.1 })
        return [0, 0, 7, 12].forEach((note, index) => synth.tone({ type: 'square', from: hz(note), long: 0.22, level: 0.05, when: now + index * 0.12, cutoff: 2200, far: true }))
      }
      case 'card': return synth.hiss({ frequency: 1400, to: 5200, q: 1.1, long: 0.16, level: 0.09 })
      case 'punch': {
        synth.tone({ type: 'triangle', from: 210, to: 62, long: 0.16, level: 0.28 })
        return synth.hiss({ frequency: 1500, to: 500, long: 0.09, level: 0.13 })
      }
      case 'slam': {
        synth.tone({ type: 'sine', from: 170, to: 36, long: 0.45, level: 0.42, far: true })
        synth.tone({ type: 'square', from: 120, to: 46, long: 0.2, level: 0.06, cutoff: 900 })
        return synth.hiss({ frequency: 2400, to: 300, q: 0.5, long: 0.3, level: 0.2 })
      }
      case 'shield': {
        synth.tone({ type: 'sine', from: hz(24), to: hz(31), long: 0.3, level: 0.08, far: true })
        return synth.tone({ type: 'triangle', from: hz(12), long: 0.2, level: 0.08 })
      }
      case 'zap': return [0, 1, 2, 3, 4].forEach((index) => synth.tone({ type: 'sawtooth', from: 900 + Math.random() * 1400, to: 140, long: 0.07, level: 0.045, when: now + index * 0.045, cutoff: 4200 }))
      case 'hype': return run([0, 4, 7, 12, 16], 0.05, 0.06, 'square')
      case 'guilt': return run([11, 7, 4], 0.13, 0.07, 'sine')
      case 'grand': {
        synth.tone({ type: 'sawtooth', from: hz(-12), long: 0.9, level: 0.07, cutoff: 1400, far: true })
        return run([0, 7, 11, 14, 19, 23], 0.055, 0.06)
      }
      case 'lost': return run([7, 6, 5, 4], 0.24, 0.08, 'sawtooth')
      case 'rest': return run([4, 0], 0.12, 0.05, 'sine')
    }
  }
  close(): void {
    this.stop?.()
    this.stop = null
    this.playing = null
    void this.synth?.context.close()
    this.synth = null
  }
}
