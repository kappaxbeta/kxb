import * as THREE from 'three'
import type { BeastKind, Ghost, Happening, Run, Spot } from '../rules'
import { lungeAt, newActor, sendTo } from './actor'
import { TALL } from './beasts'
import type { Bubbles } from './bubbles'
import type { Cast } from './cast'
import type { Eye } from './eye'
import type { Lens } from './lens'
import { BEAST_COLOURS, CYAN, GOLD, HABIT_COLOURS, PINK } from './palette'
import { X, Z } from './place'
import type { Sparks } from './sparks'
import { t } from '../german'

/** Acts out what happened. Every happening in the rules has its picture here, and nothing here is asked for by the rules. */
const YOURS = new THREE.Color('#ffb48f')
const HEART = new THREE.Color('#ff5a86')
const BEAM: Record<BeastKind, THREE.Color> = Object.fromEntries(Object.entries(BEAST_COLOURS).map(([kind, colour]) => [kind, new THREE.Color(kind === 'bust' ? PINK : colour)])) as Record<BeastKind, THREE.Color>
/** What a favour sounds like, over the ghost doing it. */
const SAYS: Record<Ghost['habit'], string> = { hugger: 'hug!', pointer: 'that one!', runner: 'coming through', screamer: 'AAAAA', standin: 'ow', trainee: 'um, no', sleeper: 'zzz' }
const DREAMS = ['?', 'nice wall', 'hm?', 'is that snow', 'I used to run', 'wait what'] as const
const v = (spot: Spot, high: number) => new THREE.Vector3(X(spot.x), high, Z(spot.y))

export class Show {
  private dream = 0

  constructor(private cast: Cast, private sparks: Sparks, private bubbles: Bubbles, private eye: Eye, private lens: Lens) {}

  /** Everybody to where the run has them. Those already on their way there are left to it. */
  place(run: Run): void {
    const { actors } = this.cast
    const you = actors.get(0)
    if (you) sendTo(you, run.you)
    for (const beast of run.beasts) {
      const actor = actors.get(beast.id)
      if (actor) sendTo(actor, beast)
    }
    this.placeGhosts(run)
  }
  private placeGhosts(run: Run): void {
    for (const ghost of run.ghosts) {
      const actor = this.cast.actors.get(-ghost.no)
      if (actor) sendTo(actor, ghost, 0.3)
    }
  }

  /** Above somebody's head, for ./bubbles. */
  head = (who: number): { x: number; y: number; z: number } | null => {
    const actor = this.cast.actors.get(who)
    if (!actor) return null
    const tall = actor.kind === 'ghost' ? 1.05 : actor.kind === 'you' ? 1.15 : TALL[actor.kind] + 0.2
    return { x: actor.x, y: tall, z: actor.z }
  }

  play(beats: readonly Happening[], run: Run): void {
    for (const what of beats) this.one(what, run)
  }

  private one(what: Happening, run: Run): void {
    const { actors } = this.cast
    switch (what.type) {
      case 'go':
        if (what.side === 'ghosts') this.placeGhosts(run)
        return
      case 'step':
      case 'shoved': {
        const actor = actors.get(what.who)
        if (actor) sendTo(actor, what.to)
        return
      }
      case 'bump': {
        const actor = actors.get(what.who)
        if (actor) lungeAt(actor, what.to)
        return
      }
      case 'hurt': {
        const actor = actors.get(what.who)
        if (actor) actor.hit = 1
        this.sparks.burst(v(what.at, 0.5), what.who === 0 ? HEART : YOURS, what.who === 0 ? 26 : 9 + what.n * 3, what.who === 0 ? 3.4 : 2.6)
        if (what.who !== 0) return
        this.eye.shake(0.4)
        this.lens.rip(0.55)
        return
      }
      case 'gone': {
        const actor = actors.get(what.who)
        if (actor) actor.gone = 0
        this.sparks.burst(v(what.at, 0.4), BEAM[what.kind], what.kind === 'manager' ? 160 : 24, what.kind === 'manager' ? 6 : 3.2)
        this.sparks.ring(v(what.at, 0.05), BEAM[what.kind], what.kind === 'manager' ? 4 : 0.9)
        if (what.kind === 'manager') this.eye.shake(0.6)
        return
      }
      case 'strike':
        return this.strike(what)
      case 'favour': {
        const ghost = run.ghosts.find((one) => -one.no === what.who)
        const actor = actors.get(what.who)
        if (!ghost || !actor) return
        lungeAt(actor, what.at)
        this.bubbles.say(what.who, t.any(SAYS[ghost.habit]))
        const colour = new THREE.Color(HABIT_COLOURS[ghost.habit])
        if (ghost.habit === 'pointer') this.sparks.beam(new THREE.Vector3(actor.x, 0.6, actor.z), v(what.at, 0.5), colour, 0.03, 0.35)
        else this.sparks.ring(v(what.at, 0.06), colour, ghost.habit === 'screamer' ? 1.9 : 0.7)
        return
      }
      case 'drift':
        // One in a few says so: nine of them talking is a playground.
        this.dream += 1
        if (this.dream % 3 === 0) this.bubbles.say(what.who, t(DREAMS[(this.dream / 3) % DREAMS.length]))
        return
      case 'saved':
        this.sparks.ring(v(run.you, 0.06), new THREE.Color(what.by === 'wrap' ? CYAN : '#e3c8ff'), 1)
        this.bubbles.say(what.by === 'wrap' ? 0 : what.by, what.by === 'wrap' ? t('pop!') : t.any(SAYS.standin))
        return
      case 'heart':
        this.sparks.petals(v(run.you, 0.8), 14 * what.n)
        return
      case 'call':
      case 'late':
        for (const beast of run.beasts.filter((one) => what.ids.includes(one.id))) {
          actors.set(beast.id, newActor(beast.id, beast.kind, beast))
          this.sparks.ring(v(beast, 0.05), BEAM[beast.kind], 0.9)
        }
        if (what.type === 'call') this.bubbles.say(what.who, t('SECURITY!'))
        return
      case 'clear':
      case 'out':
        this.sparks.petals(v(run.you, 0.7), what.type === 'out' ? 160 : 40)
        return
      case 'dead': {
        const you = actors.get(0)
        if (you) you.gone = 0
        this.lens.rewind()
        this.sparks.burst(v(run.you, 0.5), YOURS, 40, 3)
      }
    }
  }

  private strike({ who, kind, tiles, dash }: Extract<Happening, { type: 'strike' }>): void {
    const actor = this.cast.actors.get(who)
    if (!actor || tiles.length === 0) return
    const from = new THREE.Vector3(actor.x, 0.55, actor.z)
    const colour = BEAM[kind]
    if (dash) {
      sendTo(actor, dash, 0.05 + tiles.length * 0.035)
      this.sparks.beam(from, v(dash, 0.3), colour, 0.1, 0.3)
      return
    }
    if (kind === 'popup') {
      this.sparks.ring(new THREE.Vector3(actor.x, 0.06, actor.z), new THREE.Color(GOLD), 2, 0.4)
      this.sparks.burst(from, colour, 40, 4)
      this.eye.shake(0.15)
      return
    }
    if (tiles.length === 1) return lungeAt(actor, tiles[0])
    // A line is drawn to its far end, and a splash to every tile of it.
    const ends = kind === 'bust' ? [tiles[tiles.length - 1]] : tiles
    for (const end of ends) this.sparks.beam(from, v(end, kind === 'bust' ? 0.5 : 0.08), colour, kind === 'bust' ? 0.09 : 0.03, 0.32)
    for (const tile of tiles) this.sparks.burst(v(tile, 0.1), colour, 3, 1.6)
  }
}
