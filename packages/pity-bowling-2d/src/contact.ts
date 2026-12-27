import { ends, type Body } from './bodies'

/**
 * Two capsules touching, and the knock that pushes them apart.
 *
 * Frictionless impulses with angular terms: enough that a pin clipped on its
 * head spins away rather than sliding, which is most of what makes the scatter
 * after a good hit look like pin action instead of billiards. No friction at
 * the contact because a pin on polished maple barely has any, and leaving it
 * out keeps every collision one formula.
 */

const EPS = 1e-9
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/**
 * The closest points between segments p1-q1 and p2-q2 (Ericson, Real-Time
 * Collision Detection, 5.1.9), written into `out` as [x1, y1, x2, y2].
 */
function closest(
  p1x: number, p1y: number, q1x: number, q1y: number,
  p2x: number, p2y: number, q2x: number, q2y: number,
  out: number[],
) {
  const d1x = q1x - p1x, d1y = q1y - p1y
  const d2x = q2x - p2x, d2y = q2y - p2y
  const rx = p1x - p2x, ry = p1y - p2y
  const a = d1x * d1x + d1y * d1y
  const e = d2x * d2x + d2y * d2y
  const f = d2x * rx + d2y * ry
  let s = 0
  let t = 0
  if (a <= EPS && e <= EPS) {
    s = t = 0
  } else if (a <= EPS) {
    t = clamp01(f / e)
  } else {
    const c = d1x * rx + d1y * ry
    if (e <= EPS) {
      s = clamp01(-c / a)
    } else {
      const b = d1x * d2x + d1y * d2y
      const denom = a * e - b * b
      s = denom > EPS ? clamp01((b * f - c * e) / denom) : 0
      t = (b * s + f) / e
      if (t < 0) {
        t = 0
        s = clamp01(-c / a)
      } else if (t > 1) {
        t = 1
        s = clamp01((b - c) / a)
      }
    }
  }
  out[0] = p1x + d1x * s
  out[1] = p1y + d1y * s
  out[2] = p2x + d2x * t
  out[3] = p2y + d2y * t
}

const scratch = [0, 0, 0, 0]

export interface Hit {
  /** How fast they were closing, lane widths per second. */
  speed: number
  /** Unit normal from a to b. */
  nx: number
  ny: number
}

/**
 * Separate a and b if they overlap, and bounce them if they were closing.
 * Returns what happened, or null if they were not touching.
 */
export function collide(a: Body, b: Body, restitution: number): Hit | null {
  const [a1x, a1y, a2x, a2y] = ends(a)
  const [b1x, b1y, b2x, b2y] = ends(b)
  closest(a1x, a1y, a2x, a2y, b1x, b1y, b2x, b2y, scratch)
  let dx = scratch[2] - scratch[0]
  let dy = scratch[3] - scratch[1]
  const reach = a.r + b.r
  const d2 = dx * dx + dy * dy
  if (d2 >= reach * reach) return null
  let dist = Math.sqrt(d2)
  if (dist < EPS) {
    dx = b.x - a.x
    dy = b.y - a.y
    dist = Math.hypot(dx, dy) || 1
    if (dist < EPS) dy = 1
  }
  const nx = dx / dist
  const ny = dy / dist

  // Where they touch, and that point's offset from each centre.
  const px = (scratch[0] + nx * a.r + scratch[2] - nx * b.r) / 2
  const py = (scratch[1] + ny * a.r + scratch[3] - ny * b.r) / 2
  const rax = px - a.x, ray = py - a.y
  const rbx = px - b.x, rby = py - b.y

  // Velocity of each body at that point: v + w x r.
  const vax = a.vx - a.w * ray, vay = a.vy + a.w * rax
  const vbx = b.vx - b.w * rby, vby = b.vy + b.w * rbx
  const vn = (vbx - vax) * nx + (vby - vay) * ny

  if (vn < 0) {
    const ran = rax * ny - ray * nx
    const rbn = rbx * ny - rby * nx
    const k = a.invM + b.invM + ran * ran * a.invI + rbn * rbn * b.invI
    const j = (-(1 + restitution) * vn) / k
    a.vx -= j * nx * a.invM
    a.vy -= j * ny * a.invM
    a.w -= j * ran * a.invI
    b.vx += j * nx * b.invM
    b.vy += j * ny * b.invM
    b.w += j * rbn * b.invI
  }

  // Push out most of the overlap, shared by mass, so stacks do not jitter.
  const pen = reach - dist
  const share = (Math.max(pen - 0.0005, 0) * 0.7) / (a.invM + b.invM)
  a.x -= nx * share * a.invM
  a.y -= ny * share * a.invM
  b.x += nx * share * b.invM
  b.y += ny * share * b.invM

  return { speed: Math.max(-vn, 0), nx, ny }
}

/**
 * Keep a body inside |x| <= wall: the kickback plates beside the pin deck.
 * Each end of the spine is checked, so a pin lying across the wall is turned
 * by it, not just shoved.
 */
export function wall(b: Body, limit: number, restitution: number): number {
  const [x1, y1, x2, y2] = ends(b)
  let hardest = 0
  for (const [ex, ey] of [[x1, y1], [x2, y2]] as const) {
    const over = Math.abs(ex) + b.r - limit
    if (over <= 0) continue
    const nx = -Math.sign(ex)
    const rx = ex - nx * b.r - b.x
    const ry = ey - b.y
    const vx = b.vx - b.w * ry
    const vn = vx * nx
    if (vn < 0) {
      const rn = rx * 0 - ry * nx
      const k = b.invM + rn * rn * b.invI
      const j = (-(1 + restitution) * vn) / k
      b.vx += j * nx * b.invM
      b.w += j * rn * b.invI
      hardest = Math.max(hardest, -vn)
    }
    b.x += nx * over
  }
  return hardest
}
