import { airtime, speedAt } from './body'
import { between, clamp, mix, type Random } from './random'
import type { Block, BlockKind, Orb, Slab, SlabKind, Wall } from './pieces'

/** How far the course wanders from the middle, and how high. */
const WIDE = 4.2
export const HIGH = 9

type SlabWish = { long: number; half?: number; x?: number; y?: number; rise?: number; sway?: Slab['sway']; extra?: boolean }

/**
 * The hand that lays the course.
 *
 * It stands at the end of what has been laid (`s`, `x`, `y`) and knows how
 * fast Kappa will be when he gets there. A figure asks it for a gap that can
 * be jumped and it says how long that is; no figure ever writes a gap down in
 * metres.
 */
export class Grower {
  s = 0
  x = 0
  y = 3
  slabs: Slab[] = []
  walls: Wall[] = []
  blocks: Block[] = []
  orbs: Orb[] = []
  private ids = 0

  constructor(readonly random: Random) {}

  /** 0 at the start, near 1 a long way out. */
  get hard(): number {
    return 1 - Math.exp(-Math.max(0, this.s) / 900)
  }
  get speed(): number {
    return speedAt(this.s)
  }
  /** Metres covered in this many seconds. */
  far(seconds: number): number {
    return this.speed * seconds
  }
  pick<T>(from: readonly T[]): T {
    return from[Math.floor(this.random() * from.length)]
  }
  chance(of: number): boolean {
    return this.random() < of
  }
  /** Easy first, hard later, never quite the same. */
  grade(easy: number, hard: number): number {
    return mix(easy, hard, this.hard) * between(this.random, 0.92, 1.08)
  }
  /** A gap one jump gets over, landing `up` higher. The harder it gets, the less is left over. */
  gap(up = 0): number {
    return this.far(airtime(up) * Math.min(0.82, this.grade(0.46, 0.76)))
  }
  /** Somewhere else across, but no further than a jump can steer. */
  aside(most: number): number {
    const turn = between(this.random, -most, most)
    const x = this.x + turn
    return Math.abs(x) > WIDE ? clamp(this.x - turn, -WIDE, WIDE) : x
  }
  /** A change of height that stays inside the storeys of the jungle. */
  step(most: number): number {
    const up = between(this.random, -most, most)
    return this.y + up > HIGH || this.y + up < 0 ? -up : up
  }

  /** Lays a slab from here, and stands at its far end. */
  slab(kind: SlabKind, wish: SlabWish): Slab {
    const slab: Slab = {
      id: (this.ids += 1),
      kind,
      s0: this.s,
      s1: this.s + wish.long,
      x: wish.x ?? this.x,
      half: wish.half ?? this.grade(2.1, 1.5),
      y: wish.y ?? this.y,
      rise: wish.rise ?? 0,
      sway: wish.sway ?? null,
      extra: wish.extra ?? false,
      touched: null,
      seed: this.random(),
    }
    this.slabs.push(slab)
    if (!slab.extra) {
      this.s = slab.s1
      this.x = slab.x
      this.y = slab.y + slab.rise
    }
    return slab
  }
  wall(wish: Omit<Wall, 'id' | 'seed'>): void {
    this.walls.push({ ...wish, id: (this.ids += 1), seed: this.random() })
  }
  block(kind: BlockKind, slab: Slab, s: number, x = slab.x, half = slab.half): void {
    const base = slab.y + (slab.rise * (s - slab.s0)) / (slab.s1 - slab.s0)
    const [deep, y0, y1] = kind === 'branch' ? [0.7, 1.12, 3.4] : kind === 'root' ? [0.7, 0, 0.75] : [1.3, 0, 1.25]
    this.blocks.push({ id: (this.ids += 1), kind, s0: s - deep / 2, s1: s + deep / 2, x, half, y0: base + y0, y1: base + y1, hit: false, seed: this.random() })
  }
  orb(s: number, x: number, y: number, worth = 1): void {
    this.orbs.push({ id: (this.ids += 1), s, x, y, worth, taken: false })
  }
  /** A row lying along a slab. */
  row(slab: Slab, many = 4, x = slab.x, y = 1): void {
    const long = slab.s1 - slab.s0
    const apart = Math.min(2.2, long / (many + 1))
    const from = slab.s0 + (long - apart * (many - 1)) / 2
    for (let n = 0; n < many; n += 1) {
      const s = from + n * apart
      this.orb(s, x, slab.y + (slab.rise * (s - slab.s0)) / long + y)
    }
  }
  /** The shape of the jump itself, from where the course stands to a landing `gap` away: follow them and you make it. */
  arc(gap: number, toX: number, up: number, many = 4, push = 12): void {
    const time = gap / this.speed
    for (let n = 1; n <= many; n += 1) {
      const at = n / (many + 1)
      const t = at * time
      const drift = up - (push * time - 16 * time * time)
      this.orb(this.s + at * gap, mix(this.x, toX, at), this.y + push * t - 16 * t * t + drift * at + 0.9)
    }
  }
}
