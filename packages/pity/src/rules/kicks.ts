import type { Cell, Kind, Turn } from './pieces'

/**
 * Where a piece may end up when it turns and does not fit.
 *
 * The standard rotation tables, because they are what anybody who has played a
 * falling-block game already has in their hands: a turn against a wall slides
 * off it, and a T tucks under a ledge. Tried in order; the first that fits wins.
 *
 * Written the way they are published, with y *upwards*, and flipped once at the
 * bottom. Transcribing them already flipped is how one sign ends up wrong.
 */

type Offset = readonly [x: number, y: number]

/** For the three-wide pieces: a kick is the old turn's offsets minus the new one's. */
const FLAT: readonly Offset[] = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]]
const OFFSETS: Record<Turn, readonly Offset[]> = {
  0: FLAT,
  1: [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  2: FLAT,
  3: [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
}

/** The long piece has its own two tables, used forwards and backwards. */
const LONG_A: readonly Offset[] = [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]
const LONG_B: readonly Offset[] = [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]
const LONG: Record<string, [table: readonly Offset[], sign: 1 | -1]> = {
  '01': [LONG_A, 1],
  '10': [LONG_A, -1],
  '12': [LONG_B, 1],
  '21': [LONG_B, -1],
  '23': [LONG_A, -1],
  '32': [LONG_A, 1],
  '30': [LONG_B, -1],
  '03': [LONG_B, 1],
}

function published(kind: Kind, from: Turn, to: Turn): Offset[] {
  if (kind === 'O') return [[0, 0]]
  if (kind === 'I') {
    const [table, sign] = LONG[`${from}${to}`]
    return table.map(([x, y]) => [x * sign, y * sign])
  }
  return OFFSETS[from].map(([x, y], at) => [x - OFFSETS[to][at][0], y - OFFSETS[to][at][1]])
}

export const kicksFor = (kind: Kind, from: Turn, to: Turn): Cell[] =>
  published(kind, from, to).map(([x, y]) => ({ x, y: -y }))
