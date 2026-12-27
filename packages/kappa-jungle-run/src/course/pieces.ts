/**
 * What a course is made of.
 *
 * `s` runs along the course, `x` across it (right is positive) and `y` up, all
 * in metres. Everything is a box to the rules; only the scene knows that one
 * of them is a mushroom.
 */
export type SlabKind = 'stone' | 'log' | 'leaf' | 'bridge' | 'crumble' | 'raft' | 'mushroom'

export interface Slab {
  id: number
  kind: SlabKind
  s0: number
  s1: number
  x: number
  /** Half its width. */
  half: number
  /** The top, at its near end. */
  y: number
  /** How much higher the far end is. */
  rise: number
  /** Drifts from side to side. */
  sway: { reach: number; rate: number; phase: number } | null
  /** Not on the way: a detour with more on it. */
  extra: boolean
  /** When it was first stood on, in run time. */
  touched: number | null
  /** For whoever draws it. */
  seed: number
}

/** Something to run along the side of. `side` is where it stands, seen from the runner. */
export interface Wall {
  id: number
  s0: number
  s1: number
  x: number
  side: -1 | 1
  y0: number
  y1: number
  seed: number
}

/** A rock to go round, roots to jump, a branch to slide under. */
export type BlockKind = 'rock' | 'root' | 'branch'

export interface Block {
  id: number
  kind: BlockKind
  s0: number
  s1: number
  x: number
  half: number
  y0: number
  y1: number
  hit: boolean
  seed: number
}

export interface Orb {
  id: number
  s: number
  x: number
  y: number
  /** What it is worth. The big ones are where it is hard to be. */
  worth: number
  taken: boolean
}

/** Seconds a cracked tile stays up once somebody has stood on it. */
export const CRUMBLES = 0.6

export const topAt = (slab: Slab, s: number) => slab.y + slab.rise * Math.min(1, Math.max(0, (s - slab.s0) / (slab.s1 - slab.s0)))
export const middleAt = (slab: Slab, t: number) => (slab.sway ? slab.x + Math.sin(t * slab.sway.rate + slab.sway.phase) * slab.sway.reach : slab.x)
export const standsAt = (slab: Slab, t: number) => !(slab.kind === 'crumble' && slab.touched !== null && t > slab.touched + CRUMBLES)
