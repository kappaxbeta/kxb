import { FIELD_W, SHIELD_COUNT, SHIELD_H, SHIELD_TOP, SHIELD_W } from './field'
import type { Random } from './random'

/**
 * The four crystal shields above the cannon.
 *
 * Each is a little bitmap, one cell per field unit, cut to a hexagon. Shots
 * from either side bite into it - a ragged splat, not a clean hole, so a
 * shield wears down the way glass chips - and an alien marching through
 * grinds away whatever it overlaps. They grow back whole every wave.
 */

export interface Shield {
  /** Left edge and top edge, field units. */
  x: number
  y: number
  cells: Uint8Array
}

function hexagon(): Uint8Array {
  const cells = new Uint8Array(SHIELD_W * SHIELD_H)
  for (let r = 0; r < SHIELD_H; r++) {
    // A chamfer top and bottom: four rows in from each pointy end.
    const inset = Math.max(0, 4 - r, r - (SHIELD_H - 5))
    for (let c = inset; c < SHIELD_W - inset; c++) cells[r * SHIELD_W + c] = 1
  }
  return cells
}

export function newShields(): Shield[] {
  return Array.from({ length: SHIELD_COUNT }, (_, i) => ({
    x: Math.round((FIELD_W * (i + 1)) / (SHIELD_COUNT + 1) - SHIELD_W / 2),
    y: SHIELD_TOP,
    cells: hexagon(),
  }))
}

function cellAt(s: Shield, x: number, y: number): number {
  const c = Math.floor(x - s.x)
  const r = Math.floor(y - s.y)
  if (c < 0 || r < 0 || c >= SHIELD_W || r >= SHIELD_H) return -1
  return r * SHIELD_W + c
}

/**
 * Whether a vertical segment from y0 to y1 at x touches crystal, and where.
 * Walks it a unit at a time in the direction it was travelling, so the first
 * cell found is the one it reached first.
 */
export function hitShield(shields: Shield[], x: number, y0: number, y1: number): { s: Shield; x: number; y: number } | null {
  const dir = y1 >= y0 ? 1 : -1
  const n = Math.ceil(Math.abs(y1 - y0)) + 1
  for (const s of shields) {
    if (x < s.x || x >= s.x + SHIELD_W) continue
    for (let i = 0; i < n; i++) {
      const y = y0 + i * dir
      const k = cellAt(s, x, y)
      if (k >= 0 && s.cells[k]) return { s, x, y }
    }
  }
  return null
}

/** Chip a ragged hole round a point. */
export function splat(s: Shield, x: number, y: number, rng: Random, radius = 2.6) {
  const r = Math.ceil(radius)
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy)
      if (d > radius) continue
      // The middle always goes; the rim goes about half the time.
      if (d > radius * 0.55 && rng() < 0.45) continue
      const k = cellAt(s, x + dx, y + dy)
      if (k >= 0) s.cells[k] = 0
    }
  }
}

/** Grind away everything under a rectangle: an alien walking through. */
export function grind(shields: Shield[], x: number, y: number, w: number, h: number) {
  for (const s of shields) {
    if (x + w <= s.x || x >= s.x + SHIELD_W || y + h <= s.y || y >= s.y + SHIELD_H) continue
    for (let yy = Math.floor(y); yy < y + h; yy++) {
      for (let xx = Math.floor(x); xx < x + w; xx++) {
        const k = cellAt(s, xx, yy)
        if (k >= 0) s.cells[k] = 0
      }
    }
  }
}
