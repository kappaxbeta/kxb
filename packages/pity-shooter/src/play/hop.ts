import { heightAt, topOf, type Island } from '../world'
import type { Body } from '../rules'

/**
 * Whether there is something in the way that a jump would clear.
 *
 * One thumb steers, and the other should not have to be ready for every kerb.
 * Only for what a jump really gets over: hopping at the foot of a cliff would
 * look like the game had lost its mind.
 */

const AHEAD = 1.15
const LEAST = 0.55
const MOST = 1.45

export function lowAhead(island: Island, body: Body, yaw: number): boolean {
  if (!body.grounded || Math.hypot(body.vx, body.vz) > 3.5) return false
  const x = body.x - Math.sin(yaw) * AHEAD
  const z = body.z - Math.cos(yaw) * AHEAD
  const clears = (top: number) => top - body.y > LEAST && top - body.y < MOST
  if (clears(heightAt(island.ground, x, z))) return true
  return island.covers.some(
    (cover) => clears(topOf(cover)) && (cover.x - x) ** 2 + (cover.z - z) ** 2 < (cover.r + 0.2) ** 2,
  )
}
