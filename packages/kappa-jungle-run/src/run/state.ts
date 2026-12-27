import { Course, GLIDE_TIME, speedAt, type Orb, type RegionId, type Slab, type SlabKind, type Wall } from '../course'
import { CHARGE } from './aura'

/** Something that happened, for the ears and the eyes. The rules never read these back. */
export type Cue =
  | { type: 'jump'; from: 'ground' | 'wall' }
  | { type: 'flap' }
  | { type: 'land'; kind: SlabKind; hard: boolean }
  | { type: 'bounce' }
  | { type: 'grab' }
  | { type: 'wall' }
  | { type: 'duck' }
  | { type: 'orb'; orb: Orb; row: number }
  | { type: 'charge'; charges: number }
  | { type: 'bump'; spilled: number }
  | { type: 'crumble' }
  | { type: 'rescue'; charges: number }
  | { type: 'region'; id: RegionId; name: string }
  | { type: 'over'; far: number; found: number }

/** Being carried by the aura, from a fall to the next good stone. */
export interface Lift {
  from: { s: number; x: number; y: number }
  to: Slab
  s: number
  at: number
  long: number
}

export interface Run {
  course: Course
  phase: 'ready' | 'going' | 'over'
  t: number
  s: number
  x: number
  /** His feet. */
  y: number
  vx: number
  vy: number
  speed: number
  ground: Slab | null
  wall: Wall | null
  lift: Lift | null
  /** Seconds since his feet left something. */
  aloft: number
  /** A press that came a moment too early, still good for this long. */
  early: number
  flaps: number
  glide: number
  gliding: boolean
  ducking: number
  /** Seconds left of having run into something. */
  dazed: number
  /** Seconds left of being pushed off a wall. */
  kick: number
  /** Bonked against an edge: no more running, only falling. */
  stopped: boolean
  aura: number
  /** Every ball of the run, whatever became of it. */
  found: number
  /** Balls in a row without a pause. */
  row: number
  rowEnds: number
  region: number
  cues: Cue[]
}

export function newRun(seed: number): Run {
  const course = new Course(seed)
  const porch = course.slabs[0]
  return {
    course,
    phase: 'ready',
    t: 0,
    s: 0,
    x: 0,
    y: porch.y,
    vx: 0,
    vy: 0,
    speed: speedAt(0),
    ground: porch,
    wall: null,
    lift: null,
    aloft: 0,
    early: 0,
    flaps: 1,
    glide: GLIDE_TIME,
    gliding: false,
    ducking: 0,
    dazed: 0,
    kick: 0,
    stopped: false,
    // The first fall is on the house: nobody knows how far he jumps yet.
    aura: CHARGE,
    found: 0,
    row: 0,
    rowEnds: 0,
    region: 0,
    cues: [],
  }
}

export const farOf = (run: Run) => Math.max(0, Math.floor(run.s))
