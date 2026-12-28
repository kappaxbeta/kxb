import { clamp, freshSeed, regionAt } from '../course'
import { DRAGONS, dragonNamed, type Dragon } from '../dragons'
import { CHARGE, CHARGES, farOf, letGo, newHands, newRun, STEP, step, type Cue, type Hands, type Run } from '../run'
import { Theatre, type Instant } from '../scene'
import { createSounds, type Sounds } from './sound'
import { keep, recall } from './store'
import { t } from '../german'

/** What the screens show. A new one only when something on it changed. */
export interface Desktop {
  screen: 'cover' | 'run' | 'over'
  paused: boolean
  muted: boolean
  dragon: Dragon
  /** Whether that colour is actually standing there yet. */
  dressed: boolean
  lost: boolean
  far: number
  found: number
  charges: number
  /** How full the charge being filled is, 0 to 1. */
  filling: number
  best: number
  bestFound: number
  region: string
  /** This run has gone further than any before. */
  record: boolean
  /** Said once, big, across the middle. */
  shout: { id: number; big: string; small: string | null } | null
  /** Metres until which the moves are explained. */
  learning: boolean
}

/** So many metres before the how-to goes away by itself. */
const LEARNT = 130
/** The fall is watched for this long before the card comes up. */
const FALLING = 850

/**
 * The one place that knows a run is going on.
 *
 * It winds the rules at their own steady step, hands each finished instant to
 * the picture and each noise to the band, and keeps the small copy of it all
 * that React draws the screens from.
 */
export class Desk {
  readonly hands: Hands = newHands()
  readonly sounds: Sounds = createSounds()
  private theatre: Theatre | null = null
  private run: Run = newRun(1)
  private before = { s: 0, x: 0, y: 0 }
  private owed = 0
  private heard = new Set<() => void>()
  private shouts = 0
  private ending = 0
  private desktop: Desktop = {
    screen: 'cover',
    paused: false,
    muted: false,
    dragon: DRAGONS[0],
    dressed: false,
    lost: false,
    far: 0,
    found: 0,
    charges: 1,
    filling: 0,
    best: 0,
    bestFound: 0,
    region: regionAt(0).name,
    record: false,
    shout: null,
    learning: false,
  }

  subscribe = (tell: () => void): (() => void) => {
    this.heard.add(tell)
    return () => this.heard.delete(tell)
  }
  read = (): Desktop => this.desktop

  private set(change: Partial<Desktop>): void {
    const keys = Object.keys(change) as (keyof Desktop)[]
    if (keys.every((key) => Object.is(change[key], this.desktop[key]))) return
    this.desktop = { ...this.desktop, ...change }
    for (const tell of this.heard) tell()
  }

  /** Puts the picture up in this element. Returns the taking down. */
  open(element: HTMLElement): () => void {
    const kept = recall()
    const dragon = dragonNamed(kept.dragon)
    this.run = newRun(freshSeed())
    this.owed = 0
    const theatre = new Theatre(element)
    this.theatre = theatre
    theatre.gates.best = kept.far
    theatre.kappa.onReady = (id, ok) => {
      if (id === this.desktop.dragon.id) this.set({ dressed: ok, lost: !ok })
    }
    theatre.onFrame = (dt) => this.frame(dt)
    this.set({ best: kept.far, bestFound: kept.found, dragon, screen: 'cover', dressed: false, paused: false })
    theatre.dress(dragon)
    const hide = () => document.hidden && this.pause()
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.clearTimeout(this.ending)
      theatre.dispose()
      this.theatre = null
      this.sounds.close()
    }
  }

  wear(dragon: Dragon): void {
    // Pressing the one that would not come is asking for it again.
    if (dragon.id === this.desktop.dragon.id && !this.desktop.lost) return
    this.sounds.pick()
    keep({ dragon: dragon.id })
    this.set({ dragon, dressed: false, lost: false })
    this.theatre?.dress(dragon)
  }

  start(): void {
    window.clearTimeout(this.ending)
    // The porch on the cover is the start of the run it shows: go from there if nobody has yet.
    if (this.run.phase !== 'ready') this.run = newRun(freshSeed())
    this.owed = 0
    this.before = { s: this.run.s, x: this.run.x, y: this.run.y }
    letGo(this.hands)
    this.run.phase = 'going'
    if (this.theatre) this.theatre.gates.best = this.desktop.best
    this.set({ screen: 'run', paused: false, record: false, shout: null, learning: true })
    this.copy()
  }

  /** Back to choosing. */
  home(): void {
    window.clearTimeout(this.ending)
    this.run = newRun(freshSeed())
    this.theatre?.cut()
    this.set({ screen: 'cover', paused: false, shout: null })
  }

  pause(): void {
    if (this.desktop.screen !== 'run' || this.run.phase !== 'going') return
    letGo(this.hands)
    this.set({ paused: true })
  }
  goOn(): void {
    letGo(this.hands)
    this.owed = 0
    this.set({ paused: false })
  }
  mute(): void {
    this.sounds.mute(!this.desktop.muted)
    this.set({ muted: !this.desktop.muted })
  }

  get playing(): boolean {
    return this.desktop.screen === 'run' && !this.desktop.paused && this.run.phase === 'going'
  }
  /** Where he is across the course: a thumb steers from there. */
  get across(): number {
    return this.run.x
  }

  private frame(dt: number): Instant {
    const { run } = this
    const going = this.playing
    let cues: readonly Cue[] = []
    if (going) {
      this.owed = Math.min(0.1, this.owed + dt)
      while (this.owed >= STEP) {
        this.before = { s: run.s, x: run.x, y: run.y }
        step(run, this.hands)
        this.owed -= STEP
      }
      this.sounds.tick(run, dt)
      cues = run.cues.splice(0)
      if (cues.length > 0) {
        this.sounds.hear(run, cues)
        this.tell(cues)
      }
      this.copy()
    }
    // After the last step he goes on falling, for whoever is still watching.
    if (run.phase === 'over' && this.desktop.screen === 'run') run.y -= dt * 14
    const at = going && run.phase === 'going' ? clamp(this.owed / STEP, 0, 1) : 1
    return {
      run,
      s: this.before.s + (run.s - this.before.s) * at,
      x: this.before.x + (run.x - this.before.x) * at,
      y: this.before.y + (run.y - this.before.y) * at,
      posing: run.phase === 'ready',
      still: this.desktop.paused,
      cues,
    }
  }

  private copy(): void {
    const { run } = this
    const charges = Math.floor(run.aura / CHARGE)
    const far = farOf(run)
    const record = this.desktop.best > 0 && far > this.desktop.best
    if (record && !this.desktop.record) this.say(t('NEW BEST'), t('every metre from here is new'))
    this.set({
      far,
      found: run.found,
      charges,
      // In twentieths, so that the screens are not redrawn for a hair.
      filling: charges >= CHARGES ? 1 : Math.round(((run.aura % CHARGE) / CHARGE) * 20) / 20,
      region: regionAt(run.s).name,
      record: record || this.desktop.record,
      learning: this.desktop.learning && run.s < LEARNT,
    })
  }

  private say(big: string, small: string | null = null): void {
    this.set({ shout: { id: (this.shouts += 1), big, small } })
  }
  hush(id: number): void {
    if (this.desktop.shout?.id === id) this.set({ shout: null })
  }

  private tell(cues: readonly Cue[]): void {
    for (const cue of cues) {
      if (cue.type === 'rescue') this.say(t('AURA SAVE'), cue.charges > 0 ? t('{n} left', { n: cue.charges }) : t('that was the last one'))
      else if (cue.type === 'charge') this.say(t('AURA CHARGED'), t('it catches one fall'))
      else if (cue.type === 'region') this.say(t.any(cue.name).toUpperCase(), `${farOf(this.run)} m`)
      else if (cue.type === 'over') {
        const { best, bestFound } = this.desktop
        const kept = keep({ far: Math.max(best, cue.far), found: Math.max(bestFound, cue.found) })
        this.set({ record: cue.far > best, far: cue.far, found: cue.found, shout: null })
        this.ending = window.setTimeout(() => this.set({ screen: 'over', best: kept.far, bestFound: kept.found }), FALLING)
      }
    }
  }

  /** For tests and for measuring, not for the game. */
  get inside() {
    return { run: this.run, theatre: this.theatre }
  }
}
