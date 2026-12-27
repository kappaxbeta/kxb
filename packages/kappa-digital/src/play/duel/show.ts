import { faceOf, type Effect } from '@kxb/pity-deck/cards'
import type { Happening } from '@kxb/pity-deck/rules'
import type { Theatre } from '../../scene'
import type { Ring } from '../../village'
import { APART } from '../../village'
import type { Sound } from '../sound'
import type { Seat } from './bout'

/**
 * What a card fight looks and sounds like. The rules say what happened; every
 * kind of thing that can happen has a look of its own here, and good cards
 * make more of it than dull ones.
 */
const INK = { hit: '#ff3f7f', guard: '#01cdfe', static: '#8b5cff', heal: '#05d68a', hype: '#ffb300', guilt: '#ff71ce', nerve: '#fff36b' } as const
const GRAND = ['#ff3f7f', '#ffb300', '#05d68a', '#01cdfe', '#8b5cff']

export class Show {
  /** How far each of them has thrown themselves at the other, and how far they were knocked back. */
  private dash: Record<Seat, number> = { you: 0, them: 0 }
  private knock: Record<Seat, number> = { you: 0, them: 0 }

  constructor(
    private theatre: () => Theatre | null,
    private sound: Sound,
    private ring: Ring,
    /** The name the scene knows the other one by. */
    private them: string,
  ) {}

  at(who: Seat, high = 0.75) {
    return { x: this.ring.x + (who === 'you' ? -1 : 1) * (APART / 2), y: this.ring.y + high, z: this.ring.z }
  }
  /** Where they stand this very moment. */
  stand(who: Seat) {
    const side = who === 'you' ? 1 : -1
    const lean = Math.sin(Math.min(1, this.dash[who]) * Math.PI) * 0.6 - this.knock[who] ** 2 * 0.32
    return { ...this.at(who, 0), x: this.at(who).x + side * lean, face: (side * Math.PI) / 2 - side * 0.35 }
  }
  update(dt: number): void {
    for (const who of ['you', 'them'] as const) {
      this.dash[who] = Math.max(0, this.dash[who] - dt * 3)
      this.knock[who] = Math.max(0, this.knock[who] - dt * 2.6)
    }
  }
  private act(who: Seat, move: 'throw' | 'hurt' | 'use'): void {
    this.theatre()?.act(move, who === 'you' ? 'me' : this.them)
  }

  /** A card leaves somebody's hand: at the other one, or up in the air when it is for themselves. */
  cast(who: Seat, card: string | null, long: number, aimed: boolean): void {
    const { theatre, sound } = this
    const scene = theatre()
    const face = card ? faceOf(card) : null
    const kind = (face?.effects as readonly Effect[] | undefined)?.[0]?.do
    const colour = kind && kind in INK ? INK[kind as keyof typeof INK] : aimed ? INK.hit : INK.guard
    this.act(who, aimed ? 'throw' : 'use')
    sound.play('card')
    if (aimed) this.dash[who] = 1
    const to = aimed ? this.at(who === 'you' ? 'them' : 'you') : this.at(who, 2)
    scene?.sparks.card(this.at(who, 0.9), to, colour, long)
    if (face?.kind === 'so-sorry' || face?.kind === 'heartbroken') {
      sound.play('grand')
      GRAND.forEach((one, index) => scene?.sparks.shock(this.at(who, 0.1), one, 2.2 + index * 0.35, index * 0.09, true))
      scene?.sparks.pillar(this.at(who, 0), face.kind === 'heartbroken' ? '#ff3ea5' : '#8b5cff')
      scene?.strike(face.kind === 'heartbroken' ? '#ff3ea5' : '#8b5cff', 0.7, 0.35)
    }
  }

  happen(what: Happening): void {
    const { sound } = this
    const scene = this.theatre()
    if (!scene) return
    const { sparks, motes } = scene
    switch (what.type) {
      case 'hit': {
        const at = this.at(what.who)
        if (what.stopped > 0) {
          sparks.dome(this.at(what.who, 0.65), INK.guard, true)
          motes.throw(at.x, at.y, at.z, INK.guard, 14, 2.4)
          sound.play('shield')
        }
        if (what.n <= 0) return
        const big = Math.min(1, what.n / 16)
        sparks.shock(at, INK.hit, 0.9 + big * 1.3)
        sparks.shock({ ...at, y: this.ring.y + 0.06 }, '#ffffff', 1.2 + big * 1.4, 0.04, true)
        sparks.shards(at, INK.hit, 7 + Math.round(big * 12), 1 + big)
        motes.throw(at.x, at.y, at.z, '#fff36b', 12 + Math.round(big * 34), 2 + big * 2)
        this.act(what.who, 'hurt')
        this.knock[what.who] = 0.6 + big * 0.5
        scene.strike(INK.hit, 0.25 + big * 0.6, 0.25 + big * 0.75)
        return sound.play(big > 0.6 ? 'slam' : 'punch')
      }
      case 'guard': {
        sparks.dome(this.at(what.who, 0.65), INK.guard, false)
        return sound.play('shield')
      }
      case 'static':
      case 'zap': {
        const at = this.at(what.who, 0)
        sparks.bolts(at, INK.static)
        motes.throw(at.x, at.y + 0.7, at.z, '#c8a8ff', 22, 2.2, 2)
        scene.strike(INK.static, 0.4, what.type === 'zap' ? 0.35 : 0.1)
        if (what.type === 'zap') this.act(what.who, 'hurt')
        return sound.play('zap')
      }
      case 'heal': {
        sparks.rise('plus', this.at(what.who, 0.1), INK.heal, 7)
        return sound.play('eat')
      }
      case 'hype': {
        sparks.rise('up', this.at(what.who, 0.1), INK.hype, 6)
        sparks.pillar(this.at(what.who, 0), INK.hype)
        return sound.play('hype')
      }
      case 'guilt': {
        sparks.rise('heart', this.at('them', 0.4), INK.guilt, 7)
        return sound.play('guilt')
      }
      case 'nerve': {
        sparks.rise('up', this.at('you', 0.1), INK.nerve, 3)
        return
      }
      case 'crowd': {
        const at = this.at('you', 2.4)
        for (const colour of GRAND) motes.throw(at.x, at.y, at.z, colour, 9, 1.4, 2.5, 0.7)
        return sound.play('coin')
      }
      case 'junk': {
        for (let index = 0; index < what.n; index += 1) sparks.card(this.at('them', 0.9), this.at('you'), '#bcb2ca', 0.35 + index * 0.1)
        return sound.play('card')
      }
      case 'won': {
        for (const colour of GRAND) motes.throw(this.ring.x, this.ring.y + 1.4, this.ring.z, colour, 24, 3.2, 3, 0.55)
        sparks.rise('heart', this.at('you', 0.3), INK.guilt, 9)
        return sound.play('bar')
      }
      case 'lost': {
        // It rains a little, on one person only, and somebody is sorry.
        const at = this.at('you', 2.1)
        motes.throw(at.x, at.y, at.z, '#6fc8ff', 46, 0.8, 4, 0.7)
        sparks.rise('heart', this.at('them', 0.4), INK.guilt, 9)
        return sound.play('lost')
      }
    }
  }
}
