/**
 * The shapes, as solids that can be stood on.
 *
 * Each is described twice in a box from -1 to 1. `column` says where it is solid
 * above a point of the ground, and `across` says the same for the shape on its
 * back, when its depth has become its height. ../scene draws the same solids, so
 * what a foot lands on is what an eye sees.
 */
export type Span = [from: number, to: number]
export type Finish = 'neon' | 'solid' | 'wire' | 'glass'
export const FINISHES: readonly Finish[] = ['neon', 'solid', 'glass', 'wire']

interface Solid {
  name: string
  /** In bits. Scrapping one gives all of it back. */
  price: number
  /** What it is when it is first taken out: width, height, depth. */
  size: [number, number, number]
  column(u: number, w: number): Span[]
  across(u: number, v: number): Span[]
}

const ALL: Span[] = [[-1, 1]]
const NONE: Span[] = []
const even = (square: number): Span[] => (square < 0 ? NONE : [[-Math.sqrt(square), Math.sqrt(square)]])
/** How thick a ring is, and how wide the way through an arch. */
export const HOLE = 0.62
const arch = (u: number): number => 0.5 * Math.sqrt(Math.max(0, 1 - (u / HOLE) ** 2))

export const SHAPES = {
  platform: { name: 'Platform', price: 12, size: [3, 0.25, 3], column: () => ALL, across: () => ALL },
  ramp: { name: 'Ramp', price: 12, size: [2, 1, 3], column: (_, w) => [[-1, -w]], across: (_, v) => [[-1, -v]] },
  cube: { name: 'Cube', price: 6, size: [1, 1, 1], column: () => ALL, across: () => ALL },
  ball: { name: 'Ball', price: 8, size: [1, 1, 1], column: (u, w) => even(1 - u * u - w * w), across: (u, v) => even(1 - u * u - v * v) },
  pillar: { name: 'Pillar', price: 8, size: [0.75, 2, 0.75], column: (u, w) => (u * u + w * w > 1 ? NONE : ALL), across: (u) => even(1 - u * u) },
  cone: {
    name: 'Cone', price: 8, size: [1, 1.5, 1],
    column: (u, w) => (Math.hypot(u, w) > 1 ? NONE : [[-1, 1 - 2 * Math.hypot(u, w)]]),
    across: (u, v) => even(((1 - v) / 2) ** 2 - u * u),
  },
  pyramid: {
    name: 'Pyramid', price: 10, size: [2, 1.5, 2],
    column: (u, w) => [[-1, 1 - 2 * Math.max(Math.abs(u), Math.abs(w))]],
    across: (u, v) => (Math.abs(u) > (1 - v) / 2 ? NONE : [[-(1 - v) / 2, (1 - v) / 2]]),
  },
  ring: {
    name: 'Ring', price: 14, size: [2, 2, 0.5],
    column: (u) => {
      const out = Math.sqrt(1 - u * u)
      if (Math.abs(u) >= HOLE) return [[-out, out]]
      const hole = Math.sqrt(HOLE * HOLE - u * u)
      return [[-out, -hole], [hole, out]]
    },
    across: (u, v) => (Math.hypot(u, v) > 1 || Math.hypot(u, v) < HOLE ? NONE : ALL),
  },
  arch: {
    name: 'Arch', price: 16, size: [3, 3, 0.75],
    column: (u) => (Math.abs(u) >= HOLE ? ALL : [[arch(u), 1]]),
    across: (u, v) => (Math.abs(u) < HOLE && v < arch(u) ? NONE : ALL),
  },
  dome: {
    name: 'Dome', price: 10, size: [2, 1, 2],
    column: (u, w) => (u * u + w * w > 1 ? NONE : [[-1, 2 * Math.sqrt(1 - u * u - w * w) - 1]]),
    across: (u, v) => even(1 - ((v + 1) / 2) ** 2 - u * u),
  },
  crystal: {
    name: 'Crystal', price: 14, size: [0.75, 1.75, 0.75],
    column: (u, w) => (Math.abs(u) + Math.abs(w) > 1 ? NONE : [[Math.abs(u) + Math.abs(w) - 1, 1 - Math.abs(u) - Math.abs(w)]]),
    across: (u, v) => (Math.abs(u) + Math.abs(v) > 1 ? NONE : [[Math.abs(u) + Math.abs(v) - 1, 1 - Math.abs(u) - Math.abs(v)]]),
  },
} satisfies Record<string, Solid>

export type ShapeKind = keyof typeof SHAPES
export const SHAPE_KINDS = Object.keys(SHAPES) as ShapeKind[]
export const isShape = (kind: unknown): kind is ShapeKind => typeof kind === 'string' && Object.hasOwn(SHAPES, kind)

/** The colours a shape comes in. Any other can be mixed: see `inkOf`. */
export const SHAPE_COLOURS = ['#ff71ce', '#01e6ff', '#b967ff', '#05ffa1', '#fffb96', '#ff9a5c', '#ff3f7f', '#5b7bff', '#ffffff', '#2a1458'] as const
export const isInk = (word: unknown): word is string => typeof word === 'string' && /^#[0-9a-f]{6}$/.test(word)
/** The colour a shape is. */
export const inkOf = ({ colour, tint }: { colour: number; tint?: string }): string => tint ?? SHAPE_COLOURS[colour]
