import { DX, DY, H, W, opposite, wrapX, type Dir } from './grid'

/**
 * Anything that runs the corridors: the picker and every glitch.
 *
 * A mover is always on the lattice - a tile, a direction, and how far it has
 * got toward the next tile - never a free point that has to be snapped back
 * onto it. Turns happen only on a tile's centre, which is what makes a maze
 * feel like a maze: you cannot cut a corner, and neither can they.
 *
 * Who decides the turns is not this file's business. `step` asks `choose` at
 * every centre it passes through, and the picker answers from the player's
 * hand while a glitch answers from its target (./glitches).
 */
export interface Mover {
  x: number
  y: number
  dir: Dir
  /** 0 at the tile's centre, up to (not reaching) 1 at the next tile's. */
  progress: number
  /** False while stood still against a wall. */
  moving: boolean
}

export function mover(x: number, y: number, dir: Dir): Mover {
  return { x, y, dir, progress: 0, moving: true }
}

/** Where to draw it, in tiles, centre to centre. */
export function placeOf(m: Mover): { x: number; y: number } {
  return { x: m.x + DX[m.dir] * m.progress, y: m.y + DY[m.dir] * m.progress }
}

/**
 * Move `distance` tiles along the corridors.
 *
 * `choose` is asked at every centre and returns the direction to leave in, or
 * null to stop there. `reverse` lets a mover turn round between centres - the
 * picker may, a glitch may not, because a glitch that could dither on the spot
 * could never be dodged.
 */
export function step(
  m: Mover,
  distance: number,
  choose: (m: Mover) => Dir | null,
  reverse: Dir | null = null,
): void {
  if (reverse !== null && m.progress > 0 && reverse === opposite(m.dir)) {
    m.x = wrapX(m.x + DX[m.dir])
    m.y += DY[m.dir]
    m.progress = 1 - m.progress
    m.dir = reverse
  }
  let left = distance
  // A handful of centres per frame at most; the cap is for a frame that took a second.
  for (let guard = 0; guard < 8 && left > 0; guard += 1) {
    if (m.progress === 0) {
      const next = choose(m)
      if (next === null) {
        m.moving = false
        return
      }
      m.dir = next
      m.moving = true
    }
    const room = 1 - m.progress
    if (left < room) {
      m.progress += left
      return
    }
    left -= room
    m.x = wrapX(m.x + DX[m.dir])
    m.y = Math.max(0, Math.min(H - 1, m.y + DY[m.dir]))
    m.progress = 0
  }
}

/** Whether `m` is in the stretch of the tunnel past the ring, where glitches wade. */
export function inTunnel(m: Mover, tunnel: number | null): boolean {
  return tunnel !== null && m.y === tunnel && (m.x < 4 || m.x > W - 5)
}
