import type { Vec } from '../world'
import type { Body } from './mover'

/**
 * The shape of somebody, to a bullet: an upright drum with a ball on top.
 *
 * A little fatter than the body that is drawn. At eight position updates a
 * second somebody else's body is where they were a fifth of a second ago, and
 * a shot that looked like a hit should be one.
 */

const TORSO = 0.52
const SHOULDERS = 1.45
const HEAD = 0.29
const HEAD_AT = 1.68

export type Struck = { far: number; head: boolean }

/** How far along the line this body is struck, or null if it is missed (or further than `max`). */
export function strike(body: Body, from: Vec, dir: Vec, max: number): Struck | null {
  const head = ball(from, dir, body.x, body.y + HEAD_AT, body.z, HEAD)
  const torso = drum(from, dir, body)
  const far = Math.min(head, torso)
  return far < max ? { far, head: head < torso } : null
}

function ball(from: Vec, dir: Vec, x: number, y: number, z: number, r: number): number {
  const ox = from.x - x
  const oy = from.y - y
  const oz = from.z - z
  const b = ox * dir.x + oy * dir.y + oz * dir.z
  const c = ox * ox + oy * oy + oz * oz - r * r
  const root = b * b - c
  if (root < 0 || b > 0) return Infinity
  return Math.max(0, -b - Math.sqrt(root))
}

function drum(from: Vec, dir: Vec, body: Body): number {
  const ox = from.x - body.x
  const oz = from.z - body.z
  const a = dir.x * dir.x + dir.z * dir.z
  const b = ox * dir.x + oz * dir.z
  const c = ox * ox + oz * oz - TORSO * TORSO
  const top = body.y + SHOULDERS
  if (a > 1e-9) {
    const root = b * b - a * c
    if (root < 0) return Infinity
    const near = (-b - Math.sqrt(root)) / a
    const out = (-b + Math.sqrt(root)) / a
    if (out < 0) return Infinity
    const t = Math.max(0, near)
    const y = from.y + dir.y * t
    if (y >= body.y && y <= top) return t
    // Came in over the shoulders, going down: does it land on them before it is out the far side?
    if (y > top && dir.y < 0) {
      const lid = (top - from.y) / dir.y
      if (lid <= out) return lid
    }
    return Infinity
  }
  return c < 0 && dir.y < 0 && from.y > top ? from.y - top : Infinity
}
