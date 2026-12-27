import { topOf, type Cover } from './cover'
import { heightAt, type Vec } from './ground'
import { RIM } from './land'
import type { Island } from './island'

/**
 * A straight line through the island, and what it hits first.
 *
 * The ground is marched - long strides while the ray is well clear of it,
 * short ones as it comes close, then a few halvings to find the skin - and the
 * cover is solved exactly. Shots, bots' eyes and the camera all ask this, so
 * what can be seen and what can be shot are the same thing.
 */

/** How far along `dir` (a unit vector) the island is hit, or `max` for sky. */
export function castIsland(island: Island, from: Vec, dir: Vec, max: number): number {
  let near = castGround(island, from, dir, max)
  for (const cover of island.covers) near = castCover(cover, from, dir, near)
  return near
}

function castGround(island: Island, from: Vec, dir: Vec, max: number): number {
  const { ground } = island
  let last = 0
  let t = 0
  while (t < max) {
    const x = from.x + dir.x * t
    const z = from.z + dir.z * t
    const clear = from.y + dir.y * t - heightAt(ground, x, z)
    if (clear < 0) {
      let low = last
      let high = t
      for (let halving = 0; halving < 7; halving += 1) {
        const mid = (low + high) / 2
        const under =
          from.y + dir.y * mid < heightAt(ground, from.x + dir.x * mid, from.z + dir.z * mid)
        if (under) high = mid
        else low = mid
      }
      return high
    }
    // Past the island and climbing: nothing out there but sky.
    if (dir.y >= 0 && x * x + z * z > (RIM + 12) ** 2 && x * dir.x + z * dir.z > 0) return max
    last = t
    t += Math.min(2.5, Math.max(0.3, clear * 0.45))
  }
  return max
}

function castCover(cover: Cover, from: Vec, dir: Vec, max: number): number {
  const ox = from.x - cover.x
  const oz = from.z - cover.z
  const a = dir.x * dir.x + dir.z * dir.z
  const b = ox * dir.x + oz * dir.z
  const c = ox * ox + oz * oz - cover.r * cover.r
  const top = topOf(cover)
  if (c > 0 && b > 0) return max
  const root = b * b - a * c
  if (root < 0) return max
  let best = max
  if (a > 1e-9) {
    const side = (-b - Math.sqrt(root)) / a
    const y = from.y + dir.y * side
    if (side > 0 && side < best && y < top && y > cover.y) best = side
  }
  if (dir.y < 0 && from.y > top) {
    const lid = (top - from.y) / dir.y
    const x = ox + dir.x * lid
    const z = oz + dir.z * lid
    if (lid < best && x * x + z * z < cover.r * cover.r) best = lid
  }
  return best
}

/** Whether nothing on the island is between two points. */
export function clearBetween(island: Island, a: Vec, b: Vec): boolean {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dz = b.z - a.z
  const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
  if (far < 0.01) return true
  return castIsland(island, a, { x: dx / far, y: dy / far, z: dz / far }, far) >= far - 0.05
}
