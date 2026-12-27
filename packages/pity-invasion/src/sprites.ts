/**
 * The pixel art: three kinds of alien, the prism, and your cannon.
 *
 * Written out as text so the picture is the source - `#` is a lit pixel, `.`
 * is not - and one field unit is one pixel. Each alien has two poses and
 * swaps between them every march step, which is all the animation a marching
 * thing needs.
 *
 * These are this game's own creatures, not anybody else's: a jellyfish with
 * frilly legs up top, a staring eye in the middle, and a little cat-eared
 * blob at the bottom, nearest you and worth the least.
 */

export type Bitmap = readonly string[]

export type Kind = 'jelly' | 'eye' | 'cat'

export const KINDS: readonly Kind[] = ['jelly', 'eye', 'cat']

/** Points for each kind, top row worth the most. */
export const POINTS: Record<Kind, number> = { jelly: 30, eye: 20, cat: 10 }

/** Which kind stands in each of the five rows, top first. */
export const ROW_KIND: readonly Kind[] = ['jelly', 'eye', 'eye', 'cat', 'cat']

export const ALIEN: Record<Kind, readonly [Bitmap, Bitmap]> = {
  jelly: [
    [
      '....###....',
      '..#######..',
      '.#########.',
      '##..###..##',
      '###########',
      '.#.#.#.#.#.',
      '.#.#.#.#.#.',
      '#..#...#..#',
    ],
    [
      '....###....',
      '..#######..',
      '.#########.',
      '##..###..##',
      '###########',
      '#.#.#.#.#.#',
      '#.#.#.#.#.#',
      '.#...#...#.',
    ],
  ],
  eye: [
    [
      '.#.......#.',
      '..#.....#..',
      '..#######..',
      '.##.....##.',
      '##..###..##',
      '##..###..##',
      '.##.....##.',
      '..#######..',
      '.#.#...#.#.',
    ],
    [
      '#.........#',
      '.#.......#.',
      '..#######..',
      '.##.....##.',
      '##.###...##',
      '##.###...##',
      '.##.....##.',
      '..#######..',
      '..#.#.#.#..',
    ],
  ],
  cat: [
    [
      '.#.......#.',
      '.##.....##.',
      '.#########.',
      '###.###.###',
      '###########',
      '####...####',
      '.#########.',
      '.#.#...#.#.',
    ],
    [
      '.#.......#.',
      '.##.....##.',
      '.#########.',
      '###.###.###',
      '###########',
      '####...####',
      '.#########.',
      '#.#.....#.#',
    ],
  ],
}

/** The bonus that crosses the top: a little crystal pyramid with lights along its waist. */
export const PRISM: Bitmap = [
  '.......##.......',
  '.....######.....',
  '...##########...',
  '.##.##.##.##.##.',
  '################',
  '..###......###..',
  '...#........#...',
]

export const SHIP: Bitmap = [
  '......#......',
  '.....###.....',
  '.....###.....',
  '..#.#####.#..',
  '.###########.',
  '#############',
  '##.##...##.##',
  '#...........#',
]

export const widthOf = (b: Bitmap) => b[0].length
export const heightOf = (b: Bitmap) => b.length
