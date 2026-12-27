import type { Fight } from './fight'
import { newJelly, stock, type Fish, type Jelly } from './fish'
import { DAY, jellies } from './night'
import { pityLevel } from './pity'
import { seeded, type Random } from './random'
import { TIP, type Sea } from './sea'
import type { Kind } from './species'

/**
 * What a game is: everything there is to know about one evening, how a new one
 * starts, and what can be said to have happened in it. How one moment leads to
 * the next is ./game, which hands these on, so nobody has to know there are two.
 *
 * Phases: `ready` (on the pier); `winding` (holding, the cast grows and
 * shrinks); `flying` (the hook is in the air); `sinking` (it is in the water
 * and yours to raise and lower); `fighting`; `mending` (the line snapped);
 * `dusk` (the sun is down and the bucket is being counted); `over`.
 */
export type Phase = 'ready' | 'winding' | 'flying' | 'sinking' | 'fighting' | 'mending' | 'dusk' | 'over'

export interface Hook {
  x: number
  y: number
  vy: number
  /** Seconds it stays extra interesting after changing direction. */
  lively: number
}

/** A fish in the air between the water and the bucket. */
export interface Leap {
  kind: Kind
  x: number
  scale: number
  /** 0 at the water, 1 in the bucket. */
  t: number
  /** It came by itself. */
  gift: boolean
}

export interface Game {
  rng: Random
  sea: Sea
  phase: Phase
  /** Seconds left in `flying`, `mending` or `dusk`. */
  timer: number
  night: number
  /** Seconds of sun left. */
  day: number
  /** The sun is down but there is a fish on: it may still count. */
  late: boolean
  score: number
  /** Points in the bucket tonight. A night that came up short leaves them there for the next try. */
  tonight: number
  lures: number
  /** Everything that got away, weighed by ./pity. */
  sorrow: number
  /** Fish landed in a row without losing one. */
  streak: number
  /** How far the cast is wound, 0 to 1, and which way it is going. */
  power: number
  winding: 1 | -1
  hook: Hook
  fish: Fish[]
  jellies: Jelly[]
  fight: Fight | null
  leaps: Leap[]
  /** Everything landed so far, by kind. */
  bucket: Partial<Record<Kind, number>>
  jump: number | null
  held: boolean
  /** Whether dusk leads to another night or to the last card. */
  done: boolean
  beatWait: number
  beats: number
  ids: number
}

export type GameEvent =
  | { type: 'wind' }
  | { type: 'cast'; power: number }
  | { type: 'splash'; x: number; big: boolean }
  | { type: 'up' }
  | { type: 'bite'; kind: Kind; x: number; y: number }
  | { type: 'warn' }
  | { type: 'run' }
  | { type: 'calm' }
  | { type: 'sting'; x: number; y: number }
  | { type: 'snap'; x: number; y: number; pity: number; lures: number }
  | { type: 'slip'; x: number; y: number; pity: number }
  | { type: 'jump'; kind: Kind; x: number }
  | { type: 'landed'; kind: Kind; points: number; streak: number; gift: boolean; tonight: number }
  | { type: 'enough'; night: number }
  | { type: 'late' }
  | { type: 'cleared'; night: number; spare: boolean; lures: number }
  | { type: 'short'; night: number; missing: number; pity: number; lures: number }
  | { type: 'night'; night: number; quota: number }
  | { type: 'beat'; beat: number; urgency: number }
  | { type: 'score'; score: number }
  | { type: 'over'; score: number; night: number; pity: number }

export const START_LURES = 3
export const MAX_LURES = 5

export const pityOf = (g: Game) => pityLevel(g.sorrow)

export function newGame(seed: number, sea: Sea): Game {
  const g: Game = {
    rng: seeded(seed),
    sea,
    phase: 'ready',
    timer: 0,
    night: 1,
    day: DAY,
    late: false,
    score: 0,
    tonight: 0,
    lures: START_LURES,
    sorrow: 0,
    streak: 0,
    power: 0,
    winding: 1,
    hook: { x: TIP.x, y: TIP.y, vy: 0, lively: 0 },
    fish: [],
    jellies: [],
    fight: null,
    leaps: [],
    bucket: {},
    jump: null,
    held: false,
    done: false,
    beatWait: 0.5,
    beats: 0,
    ids: 0,
  }
  fill(g)
  return g
}

/** A sea for tonight. */
export function fill(g: Game) {
  g.fish = []
  stock(g.rng, g.sea, g.fish, g.night, () => ++g.ids, true)
  g.jellies = Array.from({ length: jellies(g.night) }, () => newJelly(g.rng, g.sea))
}

/** The screen changed shape: everything keeps its place across the new sea. */
export function refit(g: Game, sea: Sea) {
  const k = sea.w / g.sea.w
  for (const thing of [...g.fish, ...g.jellies]) thing.x *= k
  // The hook is measured from the rod, which did not move.
  if (g.phase === 'sinking' || g.phase === 'fighting') g.hook.x = Math.min(sea.w - 8, TIP.x + (g.hook.x - TIP.x) * k)
  g.sea = sea
}
