/**
 * Hills out of integers.
 *
 * Gradient noise on a lattice, hashed with `Math.imul` and blended with
 * nothing but `+ - *`. No `Math.sin` anywhere, and that is the point: the
 * language only promises that sine is *about* right, so two browsers may
 * disagree in the last digit - and in a room, two people standing on ground
 * that disagrees is one of them shooting at a bump the other cannot see.
 */

/** Eight directions, unit-ish. Written out so there is no trigonometry to differ. */
const DIAGONAL = 0.7071067811865476
const GRADIENTS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [DIAGONAL, DIAGONAL],
  [-DIAGONAL, DIAGONAL],
  [DIAGONAL, -DIAGONAL],
  [-DIAGONAL, -DIAGONAL],
]

function hash(seed: number, ix: number, iz: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

function corner(seed: number, ix: number, iz: number, dx: number, dz: number): number {
  const [gx, gz] = GRADIENTS[hash(seed, ix, iz) & 7]
  return gx * dx + gz * dz
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

/** One octave, about -1 to 1. */
export function noise(seed: number, x: number, z: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const u = fade(fx)
  const v = fade(fz)
  const near = corner(seed, ix, iz, fx, fz) * (1 - u) + corner(seed, ix + 1, iz, fx - 1, fz) * u
  const far = corner(seed, ix, iz + 1, fx, fz - 1) * (1 - u) + corner(seed, ix + 1, iz + 1, fx - 1, fz - 1) * u
  return (near * (1 - v) + far * v) * 1.5
}

/** Octaves on octaves: rolling ground. About -1 to 1. */
export function hills(seed: number, x: number, z: number, octaves = 4): number {
  let sum = 0
  let size = 1
  let whole = 0
  let scale = 1
  for (let octave = 0; octave < octaves; octave += 1) {
    sum += noise(seed + octave * 101, x * scale, z * scale) * size
    whole += size
    size *= 0.48
    scale *= 2.03
  }
  return sum / whole
}

/** The same noise folded at zero, so its valleys become blades. 0 to 1, sharp at 1. */
export function ridges(seed: number, x: number, z: number, octaves = 3): number {
  let sum = 0
  let size = 1
  let whole = 0
  let scale = 1
  for (let octave = 0; octave < octaves; octave += 1) {
    const fold = 1 - Math.min(1, Math.abs(noise(seed + octave * 131, x * scale, z * scale)) * 1.6)
    sum += fold * fold * size
    whole += size
    size *= 0.45
    scale *= 2.1
  }
  return sum / whole
}

export function smooth(low: number, high: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)))
  return t * t * (3 - 2 * t)
}
