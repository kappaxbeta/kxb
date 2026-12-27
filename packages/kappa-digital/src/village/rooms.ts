import type { Thing, Who } from './state'

/** How the neighbours live. Theirs to furnish; yours to sit on. */
const room = (who: Who, list: [kind: string, x: number, z: number, turn?: number][]): Thing[] =>
  list.map(([kind, x, z, turn = 0], index) => ({ id: -1 - index, kind, place: `at:${who}`, x, y: 0, z, turn }))

export const ROOMS: Record<Who, readonly Thing[]> = {
  // Collects televisions. None of them is plugged in.
  turtle: room('turtle', [
    ['rug', 0.5, 0.5], ['couch', 0.5, 2, 2], ['tower', -4, -4], ['telly', -2, -4], ['tower', 0, -4], ['telly', 2, -4], ['telly', 4, -4],
    ['lamp', 5, -2], ['bed', -4.5, 0.5], ['fern', -5, 3], ['table', 3, 1], ['boombox', 5, 1, 3],
  ]),
  // Everything glows, and nothing is where you would put your feet.
  butterfly: room('butterfly', [
    ['tile', -3.5, -0.5], ['tile', 3.5, -0.5], ['tile', 0.5, -2.5], ['orb', 0, 0], ['lounger', -4, -2.5], ['lounger', 4, -2.5], ['lamp', -5, 2],
    ['lamp', 5, 2], ['sign', 0.5, -4], ['fern', -2, -4], ['fern', 3, -4], ['chair', -3, 2, 1], ['chair', 3, 2, 3],
  ]),
  // A dragon, and what a dragon thinks is a hoard.
  dragon: room('dragon', [
    ['bed', 0.5, -3.5], ['bust', -2, -4], ['bust', 3, -4], ['column', -5, -4], ['column', 5, -4], ['rug', 0.5, 0.5], ['cabinet', -5, 0, 1],
    ['cabinet', -5, 2, 1], ['table', 4, 1], ['chair', 5, 1, 3], ['ruin', 5, 3],
  ]),
  cowgirl: room('cowgirl', [
    ['tub', -3.5, -2.5], ['tile', 2.5, -1.5], ['tile', 4.5, -1.5], ['couch', 3.5, -4], ['boombox', 1, -4], ['fence', 3.5, 2], ['lamp', 0, -4],
    ['fern', -5, 1], ['table', -5, 3], ['chair', -3, 2, 2],
  ]),
}

/** Where each of them puts the last piece of furniture somebody gave them. Two tiles by two are kept free for it. */
export const HONOUR = { x: -2.5, z: 3.5 } as const
