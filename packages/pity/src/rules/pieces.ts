/**
 * The seven pieces, and how they turn.
 *
 * Each is written once, lying the way it arrives, inside the square box it
 * rotates in. The other three turns are computed rather than typed out: a
 * hand-written table of twenty-eight shapes is twenty-eight places to put one
 * cell wrong, and a wrong cell only shows up as a piece that feels odd.
 */

export const KINDS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const
export type Kind = (typeof KINDS)[number]

/** Quarter turns clockwise from how it arrived. */
export type Turn = 0 | 1 | 2 | 3

export interface Cell {
  x: number
  y: number
}

/** A piece in the well. `x`/`y` is its box's top-left; y grows downwards. */
export interface Piece {
  kind: Kind
  turn: Turn
  x: number
  y: number
}

const SHAPES: Record<Kind, readonly string[]> = {
  I: ['....', '####', '....', '....'],
  O: ['##', '##'],
  T: ['.#.', '###', '...'],
  S: ['.##', '##.', '...'],
  Z: ['##.', '.##', '...'],
  J: ['#..', '###', '...'],
  L: ['..#', '###', '...'],
}

export const boxOf = (kind: Kind): number => SHAPES[kind].length

function turned(cells: Cell[], box: number): Cell[] {
  return cells.map(({ x, y }) => ({ x: box - 1 - y, y: x }))
}

function turnsOf(kind: Kind): Cell[][] {
  const first = SHAPES[kind].flatMap((row, y) =>
    [...row].flatMap((mark, x) => (mark === '#' ? [{ x, y }] : [])),
  )
  const turns = [first]
  while (turns.length < 4) turns.push(turned(turns[turns.length - 1], boxOf(kind)))
  return turns
}

const TURNS = Object.fromEntries(KINDS.map((kind) => [kind, turnsOf(kind)])) as Record<
  Kind,
  Cell[][]
>

/** The four cells a piece covers, in the well's own coordinates. */
export const cellsOf = ({ kind, turn, x, y }: Piece): Cell[] =>
  TURNS[kind][turn].map((cell) => ({ x: cell.x + x, y: cell.y + y }))
