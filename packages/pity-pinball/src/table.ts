/**
 * The table, as numbers: every wall, post, bumper and lamp, where it is.
 *
 * Flat, two-dimensional and in table units - `x` across, `y` up the table
 * from the drain to the top arch, one unit about five centimetres - because
 * that is all the physics needs and all a test can check. The scene lifts the
 * same numbers into 3D (`at` in ./space); nothing here knows there is a
 * camera.
 *
 * The playfield is symmetric about x = 0 and runs from -5 to 5. The plunger
 * lane sits *outside* it on the right, 5 to 5.8, so the flippers, slings and
 * inlanes can mirror each other exactly - a table whose middle is not its
 * middle plays lopsided in a way nobody can name but everybody feels.
 */

export type Point = { x: number; y: number }

/**
 * A wall. Every kind is two-sided except `gate`, which only stops a ball on
 * its left-hand side - the normal (-dy, dx) of a → b.
 */
export type Segment = {
  a: Point
  b: Point
  kind: 'wall' | 'rubber' | 'sling' | 'gate' | 'target'
  /** Index into SLINGS or TARGETS, for the ones that score. */
  id?: number
}

export type Circle = { x: number; y: number; r: number }

export const BALL_RADIUS = 0.27

/** Down the table, in units per second squared. A real table's 6.5° pitch, slightly hurried. */
export const GRAVITY = 19

/** The playfield's own edge, and the plunger lane beside it. */
export const FIELD = { left: -5, right: 5 }
export const LANE = { inner: 5, outer: 5.8, floor: 0.8, top: 13.6 }
/** The top arch: centre and radius. It spans the playfield and the lane both. */
export const ARCH = { x: 0.4, y: 14.9, r: 5.4 }

/** Below this a ball has drained. */
export const DRAIN_Y = -0.9

/** Where a new ball sits, on the plunger's tip. */
export const PLUNGER_REST: Point = { x: (LANE.inner + LANE.outer) / 2, y: LANE.floor + BALL_RADIUS + 0.01 }

export type FlipperSpec = {
  side: 'left' | 'right'
  pivot: Point
  length: number
  /** Radius at the pivot and at the tip: a flipper is a tapered capsule. */
  r0: number
  r1: number
  /** Angles from the horizontal, toward the middle; negative points down. */
  rest: number
  up: number
}

const DEG = Math.PI / 180

export const FLIPPERS: readonly FlipperSpec[] = [
  { side: 'left', pivot: { x: -2.3, y: 2.6 }, length: 1.95, r0: 0.3, r1: 0.13, rest: -32 * DEG, up: 28 * DEG },
  { side: 'right', pivot: { x: 2.3, y: 2.6 }, length: 1.95, r0: 0.3, r1: 0.13, rest: -32 * DEG, up: 28 * DEG },
]

/** Pop bumpers: a triangle of three under the top lanes. */
export const BUMPERS: readonly Circle[] = [
  { x: -1.55, y: 12.3, r: 0.62 },
  { x: 1.55, y: 12.3, r: 0.62 },
  { x: 0, y: 10.3, r: 0.62 },
]

/** The sun: a saucer in the middle of the field that holds the ball, then spits it at a flipper. */
export const SUN: Circle = { x: 0, y: 7.2, r: 0.36 }

/** The three rollover lanes across the top, by their centres. Lit together they raise the multiplier. */
export const ROLLOVERS: readonly Circle[] = [
  { x: -1.6, y: 15.5, r: 0.42 },
  { x: 0, y: 15.5, r: 0.42 },
  { x: 1.6, y: 15.5, r: 0.42 },
]

/** Lane guides between and beside the rollovers: short walls with a post on top. */
export const ROLLOVER_GUIDES = [-2.4, -0.8, 0.8, 2.4]
export const GUIDE_SPAN = { low: 15, high: 16.1 }

/** The standup banks. Left spells HYPER, right spells WAVE; both lit lights the sun. */
export const WORDS = { left: 'HYPER', right: 'WAVE' } as const

export type Target = { a: Point; b: Point; side: 'left' | 'right'; letter: number }

function bank(side: 'left' | 'right', count: number, from: number, step: number): Target[] {
  const x = side === 'left' ? FIELD.left + 0.14 : FIELD.right - 0.14
  return Array.from({ length: count }, (_, letter) => {
    const y = from + letter * step
    return { a: { x, y: y - 0.28 }, b: { x, y: y + 0.28 }, side, letter }
  })
}

/** HYPER up the left wall, then WAVE up the right: an index here is a letter in that order. */
export const TARGETS: readonly Target[] = [...bank('left', 5, 8.0, 0.78), ...bank('right', 4, 8.4, 0.78)]

/** Slingshots: the triangles above the flippers. The edge from the third corner back to the first kicks. */
export type Sling = { corners: [Point, Point, Point]; side: 'left' | 'right' }

const LEFT_SLING: [Point, Point, Point] = [
  { x: -3.45, y: 6.5 },
  { x: -3.45, y: 4.85 },
  { x: -2.55, y: 4.2 },
]

const mirror = (p: Point): Point => ({ x: -p.x, y: p.y })

export const SLINGS: readonly Sling[] = [
  { corners: LEFT_SLING, side: 'left' },
  { corners: LEFT_SLING.map(mirror) as [Point, Point, Point], side: 'right' },
]

/** Kickbacks: where an outlane ball is fired back up, once the machine is sorry enough. */
export const KICKBACKS: readonly Circle[] = [
  { x: -4.6, y: 2.6, r: 0.5 },
  { x: 4.6, y: 2.6, r: 0.5 },
]

/** The mercy post: rises between the flippers when the machine has seen enough. */
export const MERCY_POST: Circle = { x: 0, y: 1.05, r: 0.28 }

/** Small rubber posts: the tops of the lane guides. */
export const POSTS: readonly Circle[] = ROLLOVER_GUIDES.map((x) => ({ x, y: GUIDE_SPAN.high, r: 0.14 }))

/** Points along the top arch, left to right. */
export function archPoints(steps = 28): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = Math.PI - (index / steps) * Math.PI
    return { x: ARCH.x + Math.cos(angle) * ARCH.r, y: ARCH.y + Math.sin(angle) * ARCH.r }
  })
}

function chain(points: Point[], kind: Segment['kind'] = 'wall'): Segment[] {
  return points.slice(1).map((b, index) => ({ a: points[index], b, kind }))
}

const INLANE_LEFT: Point[] = [
  { x: -4.2, y: 7.6 },
  { x: -4.2, y: 4.5 },
  // Ends on the flipper's top face just past the pivot, so a ball off the
  // inlane rolls onto the rubber rather than balancing on the pivot's cap.
  { x: -2.1, y: 2.84 },
]

const OUTER_LEFT: Point[] = [
  { x: FIELD.left, y: ARCH.y },
  { x: FIELD.left, y: 3.6 },
  { x: -3.9, y: 0 },
]

/** The walls as polylines, for drawing and for colliding: each is a run of joined points. */
export function wallRuns(): Point[][] {
  return [
    archPoints(),
    OUTER_LEFT,
    [
      { x: FIELD.right, y: LANE.top },
      { x: FIELD.right, y: 3.6 },
      { x: 3.9, y: 0 },
    ],
    INLANE_LEFT,
    INLANE_LEFT.map(mirror),
    [
      { x: LANE.outer, y: ARCH.y },
      { x: LANE.outer, y: LANE.floor - 0.3 },
      { x: LANE.inner, y: LANE.floor - 0.3 },
      { x: LANE.inner, y: 3.6 },
    ],
    ...ROLLOVER_GUIDES.map((x) => [
      { x, y: GUIDE_SPAN.high },
      { x, y: GUIDE_SPAN.low },
    ]),
  ]
}

/** The gate over the lane's mouth: a ball leaving goes through it, a ball coming back bounces. */
export const GATE: Segment = {
  a: { x: LANE.inner, y: LANE.top },
  b: { x: LANE.outer, y: LANE.top + 0.75 },
  kind: 'gate',
}

/** Every solid edge on the table that never moves. The flippers and the mercy post are not here. */
export function walls(): Segment[] {
  const segments: Segment[] = [...wallRuns().flatMap((run) => chain(run)), GATE]

  for (const [index, sling] of SLINGS.entries()) {
    const [top, bottom, foot] = sling.corners
    // The kick goes along the contact normal, so the face needs no winding.
    segments.push(
      { a: top, b: bottom, kind: 'rubber' },
      { a: bottom, b: foot, kind: 'rubber' },
      { a: foot, b: top, kind: 'sling', id: index },
    )
  }

  for (const [index, target] of TARGETS.entries()) {
    segments.push({ a: target.a, b: target.b, kind: 'target', id: index })
  }

  return segments
}
