import {
  HOLES,
  SAMPLE,
  type Bumper,
  type Hole,
  type Mound,
  type Pad,
  type Pit,
  type Point,
  type Spinner,
  type Wave,
} from './hole'
import { between, seeded, sign, type Random } from './random'
import { edge } from './shape'
import { rawHeight } from './terrain'

/**
 * Growing a course from a number.
 *
 * Each hole is walked out like a path through a park: start at the tee,
 * take three-metre strides, turn a little each stride and now and then turn
 * hard (the dogleg). The strides are smoothed into a curve, the curve gets a
 * breathing width and a fat green round the cup, hills are laid over the
 * whole field, and then the furniture goes in - posts, pits, boost strips and
 * windmills - each placed where it leaves a way through.
 *
 * Later holes are longer, narrower, hillier and busier: `difficulty` runs 0
 * at the first to 1 at the ninth and scales nearly every draw. Total turning
 * is capped, so a fairway cannot curl back over itself.
 */

const STRIDE = 3
const MAX_TURNING = 2.4

/** One sample of the centre line with its frame, for placing things. */
type Spot = Point & { tx: number; tz: number; w: number; at: number }

/** Catmull-Rom through the strides, resampled to even SAMPLE spacing. */
function smoothPath(controls: Point[]): Point[] {
  const dense: Point[] = []
  const at = (index: number) => controls[Math.max(0, Math.min(controls.length - 1, index))]
  for (let index = 0; index < controls.length - 1; index += 1) {
    const p0 = at(index - 1)
    const p1 = at(index)
    const p2 = at(index + 1)
    const p3 = at(index + 2)
    for (let step = 0; step < 24; step += 1) {
      const t = step / 24
      const t2 = t * t
      const t3 = t2 * t
      const blend = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      dense.push({
        x: blend(p0.x, p1.x, p2.x, p3.x),
        z: blend(p0.z, p1.z, p2.z, p3.z),
      })
    }
  }
  dense.push(controls[controls.length - 1])

  const even: Point[] = [dense[0]]
  let carried = 0
  for (let index = 1; index < dense.length; index += 1) {
    const a = dense[index - 1]
    const b = dense[index]
    const span = Math.hypot(b.x - a.x, b.z - a.z)
    let along = SAMPLE - carried
    while (along <= span) {
      const t = along / span
      even.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })
      along += SAMPLE
    }
    carried = span - (along - SAMPLE)
  }
  return even
}

function walk(random: Random, length: number, difficulty: number): Point[] {
  const strides = Math.ceil(length / STRIDE)
  const dogleg = random() < 0.3 + 0.45 * difficulty ? 1 + Math.floor(random() * Math.max(1, strides - 2)) : -1
  let heading = random() * Math.PI * 2
  let turned = 0
  const controls: Point[] = [{ x: 0, z: 0 }]
  for (let stride = 1; stride <= strides; stride += 1) {
    let turn = between(random, -1, 1) * (0.16 + 0.32 * difficulty)
    if (stride === dogleg) turn = sign(random) * between(random, 0.7, 1.1)
    if (Math.abs(turned + turn) > MAX_TURNING) turn = -turn * 0.5
    // The first stride leaves the tee straight: no hole opens on a bend.
    if (stride > 1) {
      heading += turn
      turned += turn
    }
    const last = controls[controls.length - 1]
    controls.push({
      x: last.x + Math.cos(heading) * STRIDE,
      z: last.z + Math.sin(heading) * STRIDE,
    })
  }
  return smoothPath(controls)
}

function spotAt(path: Point[], widths: number[], at: number): Spot {
  const a = path[Math.max(0, at - 1)]
  const b = path[Math.min(path.length - 1, at + 1)]
  const span = Math.hypot(b.x - a.x, b.z - a.z) || 1
  return {
    ...path[at],
    tx: (b.x - a.x) / span,
    tz: (b.z - a.z) / span,
    w: widths[at],
    at,
  }
}

/** A thing's footprint, for keeping things apart. */
type Taken = Point & { r: number }

function clear(taken: Taken[], x: number, z: number, r: number): boolean {
  return taken.every((other) => Math.hypot(other.x - x, other.z - z) > other.r + r)
}

export function generateHole(seed: number, number: number): Hole {
  const random = seeded(Math.imul(seed + 1, 2654435761) ^ Math.imul(number, 40503))
  const difficulty = (number - 1) / (HOLES - 1)

  // --- the line ---
  const length = between(random, 7, 10.5) + difficulty * between(random, 8, 13)
  const path = walk(random, length + 2.4, difficulty)
  const last = path.length - 1
  const teeAt = Math.round(0.9 / SAMPLE)
  const cupAt = Math.max(teeAt + 10, last - Math.round(1.2 / SAMPLE))

  // --- the width ---
  const base = between(random, 0.95, 1.3) - 0.25 * difficulty
  const breath = between(random, 0.25, 0.6)
  const breathPhase = random() * Math.PI * 2
  const green = between(random, 0.35, 0.65)
  const widths = path.map((_, index) => {
    const s = index * SAMPLE
    const cupS = cupAt * SAMPLE
    const teeS = teeAt * SAMPLE
    let w = base * (1 + 0.2 * Math.sin(s * breath + breathPhase))
    w += green * Math.exp(-(((s - cupS) / 1.4) ** 2))
    w += 0.2 * Math.exp(-(((s - teeS) / 0.9) ** 2))
    return Math.max(0.62, w)
  })

  const tee = { ...path[teeAt] }
  const cup = { ...path[cupAt] }

  // --- the ground ---
  const lift = 0.05 + 0.15 * difficulty
  const waves: Wave[] = Array.from({ length: 3 }, () => {
    const direction = random() * Math.PI * 2
    const k = (Math.PI * 2) / between(random, 3.5, 9)
    return {
      kx: Math.cos(direction) * k,
      kz: Math.sin(direction) * k,
      amp: between(random, 0.4, 1) * lift,
      phase: random() * Math.PI * 2,
    }
  })
  const mounds: Mound[] = []
  const moundCount = Math.floor(between(random, 0, 2.6)) + (difficulty > 0.5 ? 1 : 0)
  for (let index = 0; index < moundCount; index += 1) {
    const spot = spotAt(path, widths, Math.floor(between(random, teeAt + 8, cupAt - 6)))
    const across = between(random, -1, 1) * spot.w
    mounds.push({
      x: spot.x - spot.tz * across,
      z: spot.z + spot.tx * across,
      r: between(random, 0.8, 2),
      amp: sign(random) * between(random, 0.5, 1.4) * lift * 1.6,
    })
  }
  const tiltDirection = random() * Math.PI * 2
  const tiltSize = between(random, 0, 0.012 + 0.02 * difficulty)
  const tilt = {
    x: Math.cos(tiltDirection) * tiltSize,
    z: Math.sin(tiltDirection) * tiltSize,
  }
  const ground = { tilt, waves, mounds }

  // --- the furniture ---
  const line = { path, widths }
  const taken: Taken[] = [
    { ...tee, r: 1.3 },
    { ...cup, r: 1.5 },
  ]
  const lo = teeAt + 10
  const hi = cupAt - 8
  const anywhere = () => spotAt(path, widths, Math.floor(between(random, lo, Math.max(lo + 1, hi))))

  const spinners: Spinner[] = []
  if (number >= 4 && random() < 0.25 + 0.45 * difficulty) {
    for (let attempt = 0; attempt < 8 && spinners.length === 0; attempt += 1) {
      const spot = anywhere()
      const arm = spot.w - 0.34
      const reach = arm + 0.28
      const roomy = Array.from({ length: 16 }, (_, k) => (k / 16) * Math.PI * 2).every(
        (angle) => edge(line, spot.x + Math.cos(angle) * reach, spot.z + Math.sin(angle) * reach) < 0,
      )
      if (arm > 0.35 && roomy && clear(taken, spot.x, spot.z, reach)) {
        spinners.push({
          x: spot.x,
          z: spot.z,
          arm,
          speed: sign(random) * between(random, 0.8, 1.5),
          phase: random() * 6.28,
        })
        taken.push({ x: spot.x, z: spot.z, r: reach + 0.2 })
      }
    }
  }

  const pits: Pit[] = []
  const pitCount = number >= 3 && random() < 0.3 + 0.5 * difficulty ? (random() < 0.3 ? 2 : 1) : 0
  for (let attempt = 0; attempt < 12 && pits.length < pitCount; attempt += 1) {
    const spot = anywhere()
    const r = between(random, 0.24, Math.min(0.5, (2 * spot.w - 0.75) / 1.6))
    if (r < 0.2) continue
    // Pressed against one wall, so the other side always leaves a lane past it.
    const across = sign(random) * (spot.w - 0.6 * r)
    const x = spot.x - spot.tz * across
    const z = spot.z + spot.tx * across
    if (!clear(taken, x, z, r + 0.3)) continue
    pits.push({ x, z, r })
    taken.push({ x, z, r: r + 0.2 })
  }

  const bumpers: Bumper[] = []
  const bumperCount = Math.floor(between(random, 0, 1.6 + 2.6 * difficulty))
  for (let attempt = 0; attempt < 20 && bumpers.length < bumperCount; attempt += 1) {
    const spot = anywhere()
    const r = between(random, 0.15, 0.28)
    // Room for a ball on both sides, always.
    const room = spot.w - r - 0.42
    if (room < 0) continue
    const across = between(random, -room, room)
    const x = spot.x - spot.tz * across
    const z = spot.z + spot.tx * across
    if (!clear(taken, x, z, r + 0.35)) continue
    bumpers.push({ x, z, r })
    taken.push({ x, z, r })
  }

  const pads: Pad[] = []
  if (random() < 0.25 + 0.35 * difficulty) {
    for (let attempt = 0; attempt < 6 && pads.length === 0; attempt += 1) {
      const spot = anywhere()
      if (!clear(taken, spot.x, spot.z, 0.6)) continue
      pads.push({
        x: spot.x,
        z: spot.z,
        dx: spot.tx,
        dz: spot.tz,
        length: 0.9,
        width: Math.min(0.7, spot.w),
      })
      taken.push({ x: spot.x, z: spot.z, r: 0.5 })
    }
  }

  // --- the number on the card ---
  const run = (cupAt - teeAt) * SAMPLE
  const guess = 1 + run / 7 + 0.35 * pits.length + 0.5 * spinners.length + 0.15 * bumpers.length
  const par = Math.max(2, Math.min(5, Math.round(guess)))

  const margin = Math.max(...widths) + 0.6
  const xs = path.map((point) => point.x)
  const zs = path.map((point) => point.z)

  return {
    number,
    par,
    path,
    widths,
    tee,
    cup,
    teeAt,
    cupAt,
    length: run,
    ...ground,
    teeHeight: rawHeight(ground, tee.x, tee.z),
    cupHeight: rawHeight(ground, cup.x, cup.z),
    bumpers,
    pits,
    pads,
    spinners,
    bounds: {
      minX: Math.min(...xs) - margin,
      maxX: Math.max(...xs) + margin,
      minZ: Math.min(...zs) - margin,
      maxZ: Math.max(...zs) + margin,
    },
    tint: (seed + number) % 4,
  }
}

export function generateCourse(seed: number): Hole[] {
  return Array.from({ length: HOLES }, (_, index) => generateHole(seed, index + 1))
}
