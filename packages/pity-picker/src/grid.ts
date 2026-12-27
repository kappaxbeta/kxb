/**
 * The board's vocabulary: its size, what a tile can be, and the four ways out
 * of one.
 *
 * Kept apart from ./maze, which *grows* a board, because everything that moves
 * or draws needs these and none of it needs the generator.
 *
 * Twenty-one by twenty-three: odd both ways, so walls and corridors alternate
 * on a lattice (a corridor tile at odd x and odd y, a wall line between), and a
 * centre column exists to mirror around. Narrow enough that a phone held
 * upright gives every tile seventeen pixels.
 */

export const W = 21
export const H = 23
/** The mirror line. */
export const CX = (W - 1) / 2

export const FLOOR = 0
export const WALL = 1
/** Inside the glitches' nest: theirs, never the picker's. */
export const NEST = 2
/** The nest's one way in and out, only for glitches leaving or coming home. */
export const DOOR = 3
export type TileKind = typeof FLOOR | typeof WALL | typeof NEST | typeof DOOR

export interface Tile {
  x: number
  y: number
}

/** Up, left, down, right - in that order, which is also the tie-break order. */
export type Dir = 0 | 1 | 2 | 3
export const DIRS: readonly Dir[] = [0, 1, 2, 3]
export const DX = [0, -1, 0, 1] as const
export const DY = [-1, 0, 1, 0] as const
export const opposite = (dir: Dir): Dir => ((dir + 2) % 4) as Dir

/** Columns wrap, so the tunnel row's two ends are one corridor. Rows never do. */
export const wrapX = (x: number): number => ((x % W) + W) % W

export const index = (x: number, y: number): number => y * W + wrapX(x)

export function kindAt(tiles: Uint8Array, x: number, y: number): TileKind {
  if (y < 0 || y >= H) return WALL
  return tiles[index(x, y)] as TileKind
}

/** Tile distance across the wrap, for "how close is that glitch". */
export function gap(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx)
  return Math.hypot(Math.min(dx, W - dx), ay - by)
}
