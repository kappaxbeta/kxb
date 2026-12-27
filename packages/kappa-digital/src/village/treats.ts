/** What the robot sells. It is not the vendor's business, and the vendor has said so. */
export interface Treat {
  name: string
  price: number
  /** How long it lasts in whoever takes it, in seconds. */
  lasts: number
  colour: string
  /** What it is taken by. */
  verb: string
}
export const TREATS = {
  weed: { name: 'Weed', price: 25, lasts: 75, colour: '#4dff7c', verb: 'SMOKE' },
  firework: { name: 'Firework', price: 15, lasts: 0, colour: '#fffb96', verb: 'LIGHT' },
  lsd: { name: 'LSD', price: 40, lasts: 75, colour: '#ff71ce', verb: 'TAKE' },
} satisfies Record<string, Treat>
export type TreatKind = keyof typeof TREATS
/** The ones that happen inside somebody's head. */
export type HazeKind = Exclude<TreatKind, 'firework'>
export const isTreat = (kind: string): kind is TreatKind => Object.hasOwn(TREATS, kind)

/** It stands on the corner of the square and says that it is a parking meter. */
export const ROBOT = { x: 6.6, z: 1.6 } as const
