import { cellsOf, type Kind, type Piece } from './pieces'

/**
 * The pit itself: what has landed, and what still fits.
 *
 * Two rows above the visible twenty, because a piece has to exist somewhere
 * before it can be seen - and because a stack that pokes out of the top is not
 * lost yet.
 */

export const COLUMNS = 10
export const HIDDEN = 2
export const ROWS = 20 + HIDDEN

export type Row = readonly (Kind | null)[]
export type Well = readonly Row[]

const emptyRow = (): Row => Array.from({ length: COLUMNS }, () => null)

export const emptyWell = (): Well => Array.from({ length: ROWS }, emptyRow)

/** Above the top is open air: a turn at the rim may reach up there. */
export const fits = (well: Well, piece: Piece): boolean =>
  cellsOf(piece).every(
    ({ x, y }) => x >= 0 && x < COLUMNS && y < ROWS && (y < 0 || well[y][x] === null),
  )

export function land(well: Well, piece: Piece): Well {
  const rows = well.map((row) => [...row])
  for (const { x, y } of cellsOf(piece)) if (y >= 0) rows[y][x] = piece.kind
  return rows
}

/** Take out the full rows, and say which they were so they can be mourned. */
export function clear(well: Well): { well: Well; rows: number[] } {
  const rows = well.flatMap((row, y) => (row.every((cell) => cell !== null) ? [y] : []))
  if (rows.length === 0) return { well, rows }
  const kept = well.filter((_, y) => !rows.includes(y))
  return { well: [...rows.map(emptyRow), ...kept], rows }
}
