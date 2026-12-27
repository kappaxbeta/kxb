import type { BuildingKind } from '../sim'
import type { Tab } from './eye'

/** What the screens ask to be drawn. The scene reads it every frame and never writes to it. */
export type Show = {
  tab: Tab
  planet: number
  /** Whose eyes these are: the empire that is "ours". */
  me: number
  chosen: ReadonlySet<number>
  building: number | null
  rock: number | null
  /** Somewhere a fleet might be sent, drawn as a line across the galaxy. */
  route: { from: number; to: number } | null
  /** Something about to be built. `lay` kinds have many cells and the rest have one corner. */
  plan: { kind: BuildingKind; cells: [number, number][]; fits: boolean } | null
  /** Cells worth looking at while choosing a place, by cell index. */
  hints: ReadonlyMap<number, 1 | 2 | 3>
  /** The cover: the camera wanders by itself and nothing is marked. */
  cruise: boolean
}

export const NOTHING: Show = { tab: 'surface', planet: 0, me: 0, chosen: new Set(), building: null, rock: null, route: null, plan: null, hints: new Map(), cruise: false }

/** What is under a finger. */
export type Hit =
  | { what: 'troop' | 'ship'; id: number; owner: number; x: number; y: number }
  | { what: 'building'; id: number; x: number; y: number }
  | { what: 'ground'; x: number; y: number }
  | { what: 'planet'; id: number }
  | { what: 'rock'; id: number }
  | null
