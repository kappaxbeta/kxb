import type { Words } from '../german'
import type { BuildingKind, Level, Mode, Shape } from '../sim'
import type { Tab } from '../scene'

/** What this one player is looking at and holding. Never part of the war, never saved, never sent. */
export type Panel = 'build' | 'people' | 'army' | 'fleet' | 'menu' | 'saves' | null
export type Drawer = 'home' | 'food' | 'dig' | 'war' | 'lay'

/** What can be in hand: something to build, or the thing that takes it away again. */
export type Tool = BuildingKind | 'raze'

export type Settings = { mode: Mode; level: Level; lords: number; seed: number }

export type Ui = {
  screen: 'cover' | 'war'
  tab: Tab
  planet: number
  panel: Panel
  drawer: Drawer
  tool: Tool | null
  /** What was just put away, for whoever wants another. */
  again: Tool | null
  /** Where the thing in hand would go, and the cells a stroke has painted so far. */
  spot: [number, number] | null
  stroke: [number, number][]
  building: number | null
  chosen: ReadonlySet<number>
  shape: Shape
  boxing: boolean
  box: [number, number, number, number] | null
  rock: number | null
  /** Where the fleet being put together is going, and what goes with it. */
  target: number | null
  busy: string | null
  settings: Settings
}

export const LAID: readonly BuildingKind[] = ['street', 'wall', 'gate']
export const isLaid = (kind: Tool | null): kind is 'street' | 'wall' | 'gate' => kind !== null && kind !== 'raze' && LAID.includes(kind)

export const DRAWERS: Record<Drawer, { name: Words; kinds: BuildingKind[] }> = {
  home: { name: 'LIVE', kinds: ['home', 'street', 'club', 'depot'] },
  food: { name: 'EAT', kinds: ['farm', 'mill', 'diner', 'brewery', 'granary'] },
  dig: { name: 'DIG', kinds: ['lumber', 'quarry', 'mine', 'goldmine', 'depot'] },
  war: { name: 'FIGHT', kinds: ['barracks', 'yard', 'tower', 'cannon'] },
  lay: { name: 'WALLS', kinds: ['wall', 'gate', 'street'] },
}

export const freshUi = (settings: Settings): Ui => ({
  screen: 'cover', tab: 'surface', planet: 0, panel: null, drawer: 'home', tool: null, again: null, spot: null, stroke: [], building: null, chosen: new Set(),
  shape: 'square', boxing: false, box: null, rock: null, target: null, busy: null, settings,
})
