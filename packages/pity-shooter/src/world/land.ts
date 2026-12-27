import { hills, noise, ridges, smooth } from './noise'
import { between, seeded } from './random'

/**
 * How high the ground is, before anything stands on it.
 *
 * Four kinds of land, because four different fights happen on them:
 *
 *   dunes    long rolling hills; you lose people behind the next one
 *   mesas    flat terraces with cliffs, and ramps where the noise says so
 *   craters  bowls with raised lips; whoever holds the lip holds the bowl
 *   shards   blades of rock and the corridors between them
 *
 * All four settle toward the middle height near the rim and then fall away
 * past it, so the island has an edge you can see and a field to stop you
 * before it (`RIM`, enforced in ../rules/mover).
 */

export const LANDS = ['dunes', 'mesas', 'craters', 'shards'] as const
export type Land = (typeof LANDS)[number]

/**
 * Metres from the middle to where the field stops you.
 *
 * Small enough that six people keep running into each other. It was 52, and a
 * walk across it could take a quarter of a minute without meeting anybody.
 */
export const RIM = 42

type Crater = { x: number; z: number; r: number; deep: number }

function cratersOf(seed: number): Crater[] {
  const random = seeded(Math.imul(seed + 7, 2654435761))
  const made: Crater[] = []
  for (let attempt = 0; attempt < 80 && made.length < 7; attempt += 1) {
    const r = between(random, 7, 15)
    const x = between(random, -RIM + 6, RIM - 6)
    const z = between(random, -RIM + 6, RIM - 6)
    if (x * x + z * z > (RIM - 4) * (RIM - 4)) continue
    const apart = made.every((other) => (other.x - x) ** 2 + (other.z - z) ** 2 > ((other.r + r) * 0.75) ** 2)
    if (apart) made.push({ x, z, r, deep: between(random, 0.24, 0.36) * r })
  }
  return made
}

function dunes(seed: number, x: number, z: number): number {
  return 6 + hills(seed, x / 27, z / 27, 4) * 8.5
}

/** Height quantised into steps, the step's face as steep as `ramp` lets it be. */
function mesas(seed: number, x: number, z: number): number {
  const STEP = 3.1
  const raw = (hills(seed, x / 30, z / 30, 3) * 0.95 + 0.5) * 4
  const level = Math.floor(raw)
  const within = raw - level
  // Where this second noise is high the riser is a ramp you can run up; elsewhere, a cliff.
  const ramp = smooth(-0.05, 0.35, noise(seed + 900, x / 17, z / 17))
  const width = 0.1 + ramp * 0.9
  const rise = smooth(0.5 - width / 2, 0.5 + width / 2, within)
  return (level + rise) * STEP + hills(seed + 40, x / 9, z / 9, 2) * 0.22
}

function cratered(seed: number, craters: readonly Crater[], x: number, z: number): number {
  let height = 6.5 + hills(seed, x / 34, z / 34, 3) * 3.4
  for (const crater of craters) {
    const d2 = (x - crater.x) ** 2 + (z - crater.z) ** 2
    const reach = crater.r * 1.45
    if (d2 > reach * reach) continue
    const d = Math.sqrt(d2) / crater.r
    if (d < 1) height -= crater.deep * (1 - d * d)
    // The lip: a hump that peaks at the edge and is gone by 1.45 radii.
    const lip = 1 - Math.min(1, Math.abs(d - 1) / 0.45)
    height += crater.deep * 0.42 * lip * lip * (3 - 2 * lip)
  }
  return height
}

function shards(seed: number, x: number, z: number): number {
  const floor = 3.2 + hills(seed + 60, x / 24, z / 24, 3) * 2.6
  const blade = ridges(seed, x / 25, z / 25, 2)
  return floor + smooth(0.46, 0.92, blade) * 9
}

/** The land as a function, its craters already drawn. */
export function landOf(seed: number, land: Land): (x: number, z: number) => number {
  const craters = land === 'craters' ? cratersOf(seed) : []
  return (x, z) => {
    const away = Math.sqrt(x * x + z * z)
    const raw =
      land === 'dunes'
        ? dunes(seed, x, z)
        : land === 'mesas'
          ? mesas(seed, x, z)
          : land === 'craters'
            ? cratered(seed, craters, x, z)
            : shards(seed, x, z)
    // Calm by the rim, so nobody is walled in against the field, then off the edge.
    const calm = raw + (5.5 - raw) * smooth(RIM - 10, RIM + 1, away)
    const over = Math.max(0, away - RIM - 1.5)
    return calm - over * over * 0.55
  }
}
