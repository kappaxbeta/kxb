/** Something to furnish with, indoors or out. Sizes are in tiles. */
export interface Seat {
  pose: 'sit' | 'lie'
  /** How high the seat is, and where on it, from the middle of the thing facing south. */
  y: number
  spots: readonly { x: number; z: number }[]
}
export interface ThingKind {
  name: string
  w: number
  d: number
  /** Zero lies flat: it is walked over, and other things may stand on it. */
  h: number
  price: number
  /** Bars of signal before the vendor has it. */
  needs: number
  seat?: Seat
}

const sit = (y: number, ...xs: number[]): Seat => ({ pose: 'sit', y, spots: xs.map((x) => ({ x, z: 0.08 })) })
const lie = (y: number, ...xs: number[]): Seat => ({ pose: 'lie', y, spots: xs.map((x) => ({ x, z: 0 })) })

export const THINGS: Record<string, ThingKind> = {
  chair: { name: 'Shell chair', w: 1, d: 1, h: 0.45, price: 30, needs: 1, seat: sit(0.42, 0) },
  couch: { name: 'Wave couch', w: 2, d: 1, h: 0.45, price: 70, needs: 1, seat: sit(0.42, -0.45, 0.45) },
  lounger: { name: 'Sun lounger', w: 1, d: 2, h: 0.34, price: 55, needs: 1, seat: lie(0.34, 0) },
  towel: { name: 'Checker towel', w: 1, d: 2, h: 0, price: 18, needs: 1, seat: lie(0.03, 0) },
  bed: { name: 'Water bed', w: 2, d: 2, h: 0.45, price: 120, needs: 1, seat: lie(0.47, -0.45, 0.45) },
  table: { name: 'Glass table', w: 1, d: 1, h: 0.6, price: 35, needs: 1 },
  rug: { name: 'Sunset rug', w: 2, d: 2, h: 0, price: 40, needs: 1 },
  tile: { name: 'Checker floor', w: 2, d: 2, h: 0, price: 16, needs: 1 },
  gift: { name: 'Gift box', w: 1, d: 1, h: 0.75, price: 22, needs: 1 },
  lamp: { name: 'Moon lamp', w: 1, d: 1, h: 1.6, price: 40, needs: 1 },
  fern: { name: 'Office fern', w: 1, d: 1, h: 1.1, price: 25, needs: 1 },
  fence: { name: 'Laser fence', w: 2, d: 1, h: 0.8, price: 15, needs: 1 },
  telly: { name: 'Tube telly', w: 1, d: 1, h: 0.95, price: 60, needs: 1 },
  column: { name: 'Marble column', w: 1, d: 1, h: 2.4, price: 60, needs: 2 },
  ruin: { name: 'Broken column', w: 1, d: 1, h: 0.9, price: 45, needs: 2 },
  boombox: { name: 'Boombox', w: 1, d: 1, h: 0.6, price: 75, needs: 2 },
  sign: { name: 'Neon sign', w: 2, d: 1, h: 1.7, price: 80, needs: 2 },
  bust: { name: 'Marble head', w: 1, d: 1, h: 1.7, price: 110, needs: 3 },
  cabinet: { name: 'Arcade machine', w: 1, d: 1, h: 1.9, price: 140, needs: 3 },
  fountain: { name: 'Pixel fountain', w: 2, d: 2, h: 0.5, price: 180, needs: 3 },
  tub: { name: 'Bubble tub', w: 2, d: 2, h: 0.5, price: 200, needs: 4, seat: sit(0.3, -0.42, 0.42) },
  tower: { name: 'Telly tower', w: 1, d: 1, h: 2.6, price: 190, needs: 4 },
  orb: { name: 'Floating orb', w: 1, d: 1, h: 0.3, price: 260, needs: 5 },
}

/** How a thing lies on the ground once it has been turned. */
export const footprint = (kind: ThingKind, turn: number): [w: number, d: number] => (turn % 2 === 0 ? [kind.w, kind.d] : [kind.d, kind.w])
