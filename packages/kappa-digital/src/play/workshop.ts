import { t } from '../german'
import {
  combine, copyAll, formAll, heightOf, partsOf, scrapAll, SHAPES, tallness, takeApart, takeOut, touching, unscrapAll, worthOfShapes,
  type Body, type Form, type Place, type Shape, type ShapeKind, type Solid,
} from '../village'
import type { Office } from './office'

const PACE = 5

/** The Shape Lab: buying shapes, forming the one in hand, and making sculptures of them. */
export class Workshop {
  held: Shape | null = null
  private last: Shape[] = []
  private drift = { x: 0, z: 0 }

  constructor(private office: Office) {}

  get parts(): Shape[] {
    return this.held ? partsOf(this.office.village(), this.held) : []
  }
  /** What the screen has to know about it. */
  look() {
    const { parts } = this
    return {
      held: this.held && { ...this.held }, parts: parts.length, touch: this.held ? touching(this.office.village(), parts).length : 0, worth: worthOfShapes(parts), scrapped: this.last.length > 0 ? worthOfShapes(this.last) : 0,
    }
  }
  take(shape: Shape): void {
    this.held = shape
    this.drift = { x: 0, z: 0 }
  }
  drop(): void {
    this.held = null
  }

  make(kind: ShapeKind, place: Place, body: Body, solids: readonly Solid[]): void {
    const { office } = this
    if (place !== 'out' && place !== 'home') return this.no(t('This is not your house to build in.'))
    const [x, z] = [body.x + Math.sin(body.face) * 2, body.z + Math.cos(body.face) * 2]
    const village = office.village()
    const shape = takeOut(village, kind, place, x, z, solids, body.y)
    if (!shape) return this.no(village.bits < SHAPES[kind].price ? t('Not enough bits. The vendor pays for fruit and flowers.') : t('That is as many shapes as one village can hold.'))
    this.take(shape)
    office.sound.play('put')
    office.changed()
  }
  shape(how: Form): void {
    if (!this.held) return
    if (!formAll(this.parts, this.held, how)) return
    // A colour is dragged through, not chosen, and need not tick at every step.
    if (!('tint' in how)) this.office.sound.play('form')
    this.office.changed()
  }
  combine(): void {
    if (!this.held) return
    const count = combine(this.office.village(), this.held)
    if (count === 0) return this.no(t('Nothing touches it yet. Move it against another shape.'))
    this.office.sound.play('bar')
    this.sparkle('#05ffa1')
    this.office.changed()
    this.office.say(t('Combined into a sculpture of {n}.', { n: count }))
  }
  apart(): void {
    if (!this.held) return
    takeApart(this.office.village(), this.held)
    this.office.sound.play('lift')
    this.office.changed()
  }
  copy(): void {
    const twin = this.held && copyAll(this.office.village(), this.held)
    if (!twin) return this.no(t('No room or not enough bits for another one.'))
    this.take(twin)
    this.office.sound.play('put')
    this.office.changed()
  }
  scrap(): void {
    if (!this.held) return
    this.sparkle('#ff3f7f')
    this.last = scrapAll(this.office.village(), this.held)
    this.drop()
    this.office.sound.play('lift')
    this.office.changed()
  }
  unscrap(): void {
    if (this.last.length === 0) return
    if (!unscrapAll(this.office.village(), this.last)) return this.no(t('The bits for it are gone.'))
    this.take(this.last[0])
    this.last = []
    this.office.sound.play('put')
    this.office.changed()
  }
  /** Another village: nothing out of the last one can be brought back in it. */
  forget(): void {
    this.drop()
    this.last = []
  }

  /** The thumb moves the shape instead of the feet. */
  steer(x: number, z: number, dt: number): void {
    this.drift.x += x * PACE * dt
    this.drift.z += z * PACE * dt
    const [dx, dz] = [Math.trunc(this.drift.x * 4) / 4, Math.trunc(this.drift.z * 4) / 4]
    if (!dx && !dz) return
    this.drift.x -= dx
    this.drift.z -= dz
    this.shape({ move: [dx, 0, dz] })
  }
  /** Where to look, and from how far, to see all of it. */
  aim() {
    const { parts } = this
    const middle = (side: 'x' | 'z') => (Math.min(...parts.map((one) => one[side])) + Math.max(...parts.map((one) => one[side]))) / 2
    const wide = Math.max(...parts.flatMap((one) => [Math.abs(one.x - middle('x')) * 2 + one.w, Math.abs(one.z - middle('z')) * 2 + one.d]))
    const high = heightOf(parts)
    return { x: middle('x'), y: Math.min(...parts.map((one) => one.y)) + high / 2, z: middle('z'), reach: 8 + Math.max(high, wide) * 1.5, tilt: 0.42 }
  }
  private sparkle(colour: string): void {
    for (const one of this.parts.slice(0, 8)) this.office.burst(colour, 14, { x: one.x, y: one.y + tallness(one) / 2, z: one.z })
  }
  private no(why: string): void {
    this.office.sound.play('no')
    this.office.say(why)
  }
}
