import type { Duels } from './duel'
import type { ShapeKind, Finish } from './shape-kinds'

/** The three critters a player can be, and the cowgirl, who only lives here. */
export type Kind = 'dragon' | 'turtle' | 'butterfly'
export type Who = Kind | 'cowgirl'

/** Outside, the player's own house, the club under the square, or the house of a neighbour. */
export type Place = 'out' | 'home' | 'club' | `at:${Who}`

/** Everything a pocket can hold is one word: `seed:tulip`, `flower:tulip`, `fruit:peach`, `thing:couch`. */
export type Item = `${'seed' | 'flower' | 'fruit' | 'thing' | 'treat'}:${string}`

export interface Plant {
  id: number
  kind: string
  x: number
  z: number
  /** When it was planted and when it was last picked, by the wall clock in milliseconds. */
  at: number
  picked: number
}

export interface Thing {
  id: number
  kind: string
  place: Place
  x: number
  y: number
  z: number
  /** Quarter turns. */
  turn: number
}

/** One piece of a sculpture. `y` is where its underside is; sizes are before it is turned. */
export interface Shape {
  id: number
  shape: ShapeKind
  place: Place
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  /** Steps of fifteen degrees. */
  turn: number
  /** On its back: what was its height now runs along the ground. */
  lay: boolean
  colour: number
  /** Any colour at all, as #rrggbb. While there is one, it is the one that shows. */
  tint?: string
  finish: Finish
  /** Shapes with the same number have been combined into one sculpture. */
  group?: number
}

/** A letter a neighbour wrote. `gift` is there until it has been unwrapped. */
export interface Letter {
  id: number
  from: Who
  text: string
  paper: number
  wrap: number
  at: number
  read: boolean
  gift?: Item
}
/** A letter on its way to a neighbour, or a present they still have to say thank you for. */
export interface Sent {
  to: Who
  text: string
  gift?: Item
  /** When the answer arrives. */
  due: number
  /** Handed over in person rather than posted. */
  hand?: true
}

export interface Village {
  v: 1
  seed: number
  me: { kind: Kind; colour: string }
  at: { place: Place; x: number; y: number; z: number; face: number }
  bits: number
  pockets: Partial<Record<Item, number>>
  plants: Plant[]
  things: Thing[]
  shapes: Shape[]
  /** The next id for anything put into the village. */
  next: number
  /** How many wishes each neighbour has had granted; which one they have now follows from it. */
  granted: Partial<Record<Who, number>>
  mail: Letter[]
  sent: Sent[]
  /** How much each neighbour has been given, and the piece of furniture they show off at home. */
  fond: Partial<Record<Who, number>>
  shelf: Partial<Record<Who, string>>
  /** When somebody next writes without being asked. */
  news: number
  /** The most bars the signal ever had. What it unlocked stays unlocked. */
  peak: number
  /** The player's own house: how far it has been built, what has been paid towards the next stage, and its looks. */
  home: { stage: number; paid: number; wall: number; roof: number }
  /** Whether somebody has found the switch downstairs, and what is playing. */
  club: { on: boolean; track: number }
  /** Cards won and lost for, against whoever would play. */
  duel: Duels
  /** Which of the wallpapers the player's own room wears. */
  room: number
}

export const MOST = { plants: 160, things: 160, shapes: 240 } as const
