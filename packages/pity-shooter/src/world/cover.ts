import { heightAt, steepness, type Ground } from './ground'
import { RIM } from './land'
import { between, type Random } from './random'

/**
 * Things to stand behind.
 *
 * Every one is an upright cylinder to the physics, whatever it looks like: a
 * crystal is a thin tall one, a drum a fat low one you can jump onto. One
 * shape means one collision and one ray test, and a round pillar is also the
 * shape a body slides round without catching a corner.
 */

export type CoverKind = 'crystal' | 'drum'
export type Cover = { kind: CoverKind; x: number; z: number; y: number; r: number; h: number; turn: number }

/** How far a cover is sunk, so a slope never shows daylight under it. */
const SUNK = 0.7

export function placeCover(random: Random, ground: Ground): Cover[] {
  const made: Cover[] = []
  for (let attempt = 0; attempt < 900 && made.length < 54; attempt += 1) {
    const x = between(random, -RIM, RIM)
    const z = between(random, -RIM, RIM)
    if (x * x + z * z > (RIM - 5) * (RIM - 5)) continue
    if (steepness(ground, x, z) > 0.55) continue
    const kind: CoverKind = random() < 0.62 ? 'crystal' : 'drum'
    const r = kind === 'crystal' ? between(random, 0.7, 1.35) : between(random, 1.5, 2.4)
    const h = kind === 'crystal' ? between(random, 3, 7) : between(random, 1.15, 1.45)
    const turn = random() * 6.283
    // Room for a body between any two, or a pair of them is a trap.
    if (made.some((other) => (other.x - x) ** 2 + (other.z - z) ** 2 < (other.r + r + 2.4) ** 2)) continue
    made.push({ kind, x, z, y: heightAt(ground, x, z) - SUNK, r, h: h + SUNK, turn })
  }
  return made
}

export const topOf = (cover: Cover): number => cover.y + cover.h

/** Whether a circle here would overlap any of them. */
export function crowded(covers: readonly Cover[], x: number, z: number, r: number): boolean {
  return covers.some((cover) => (cover.x - x) ** 2 + (cover.z - z) ** 2 < (cover.r + r) ** 2)
}
