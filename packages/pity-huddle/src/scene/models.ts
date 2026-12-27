import type { BufferGeometry } from 'three'
import { Kit, type Look } from './kit'
import { CYAN, GOLD, INK, MARBLE, PINK, VIOLET } from './palette'

/** Everybody and everything on the floor, facing +z. A tile is one across, and nobody is tall: what is behind them matters. */
const STONE: Look = { colour: MARBLE, marble: 1 }
const DARK: Look = { colour: INK, glow: 1 }
/** Whatever is in the coat's colour. */
const COAT: Look = { colour: '#ffffff', team: 1, glow: 0.95 }

function head(kit: Kit): void {
  kit.drum(0, 0.34, 0, 0.32, 0.16, 0.14, 9, STONE).drum(0, 0.46, 0, 0.1, 0.1, 0.07, 7, STONE)
  kit.drum(0, 0.51, 0.01, 0.17, 0.235, 0.15, 10, STONE).drum(0, 0.66, 0, 0.235, 0.17, 0.15, 10, STONE)
}

/** A marble bust that has been put on wheels, which is how it all began. */
export function lonerModel(): BufferGeometry {
  const kit = new Kit().at(0, 0, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) kit.box(x * 0.25, 0, z * 0.25, 0.1, 0.1, 0.16, DARK)
  kit.box(0, 0.09, 0, 0.74, 0.09, 0.74, COAT).box(0, 0.18, 0, 0.56, 0.16, 0.56, { colour: VIOLET })
  head(kit)
  for (let curl = 0; curl < 8; curl += 1) kit.drum(Math.sin(curl * 0.8 + 0.35) * 0.2, 0.71, Math.cos(curl * 0.8 + 0.35) * -0.18, 0.09, 0.045, 0.13, 5, COAT)
  kit.drum(0, 0.79, -0.03, 0.18, 0.06, 0.08, 7, COAT)
  // Eyes that have been looking at a wall for a while, and brows to go with them.
  for (const side of [-1, 1]) kit.box(side * 0.095, 0.6, 0.215, 0.065, 0.085, 0.04, DARK).at(side * 0.1, 0.71, 0.215, 0, 0, side * -0.45).box(0, 0, 0, 0.12, 0.028, 0.04, DARK).at(0, 0, 0)
  return kit.build()
}

/** The shy one: screwed to the floor, with a bag over its head. */
export function shyModel(): BufferGeometry {
  const kit = new Kit().at(0, 0, 0)
  kit.box(0, 0, 0, 0.92, 0.14, 0.92, { colour: GOLD, glow: 0.75 }).box(0, 0.14, 0, 0.6, 0.2, 0.6, STONE)
  for (const x of [-1, 1]) for (const z of [-1, 1]) kit.drum(x * 0.37, 0.14, z * 0.37, 0.07, 0.07, 0.05, 6, DARK)
  head(kit)
  kit.box(0, 0.47, 0, 0.5, 0.42, 0.48, { colour: '#d9a066', glow: 0.55 }).box(0, 0.89, 0, 0.4, 0.04, 0.38, { colour: '#b97f48', glow: 0.5 })
  for (const side of [-1, 1]) kit.box(side * 0.11, 0.65, 0.24, 0.09, 0.09, 0.02, DARK)
  return kit.build()
}

/** An arm round somebody: a tube of light from one of them to the next, lying along x. */
export function armModel(): BufferGeometry {
  const kit = new Kit().at(0, 0, 0)
  for (const z of [-0.16, 0.16]) kit.box(0, 0.3, z, 0.62, 0.1, 0.1, COAT)
  return kit.build()
}

/** A stump of a column. Short, so that nobody can stand behind one unseen. */
export function pillarModel(): BufferGeometry {
  const kit = new Kit().at(0, 0, 0)
  kit.box(0, 0, 0, 0.9, 0.1, 0.9, STONE).box(0, 0.1, 0, 0.94, 0.025, 0.94, { colour: CYAN, glow: 1 })
  return kit.drum(0, 0.12, 0, 0.38, 0.33, 0.3, 10, STONE).drum(0, 0.42, 0, 0.4, 0.4, 0.07, 10, STONE).build()
}

/** What the floor lies in: a tray with a kerb, pink on one side and cyan on the other. */
export function trayModel(wide: number, high: number): BufferGeometry {
  const kit = new Kit().at(0, 0, 0)
  const [x, z] = [wide / 2 + 0.13, high / 2 + 0.13]
  kit.box(0, -0.42, 0, wide + 0.5, 0.4, high + 0.5, { colour: VIOLET })
  for (const side of [-1, 1]) {
    kit.box(side * x, -0.05, 0, 0.22, 0.2, high + 0.48, { colour: side < 0 ? CYAN : PINK, glow: 0.9 })
    kit.box(0, -0.05, side * z, wide + 0.04, 0.2, 0.22, { colour: side < 0 ? PINK : CYAN, glow: 0.9 })
  }
  return kit.build()
}
