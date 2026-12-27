import { placeCover, type Cover } from './cover'
import { sampleGround, type Ground } from './ground'
import { LANDS, type Land } from './land'
import { islandName } from './name'
import { buildNav, mainland, type Nav } from './nav'
import { placeThings, type Pad, type Spot, type Stand } from './places'
import { islandCode, seeded } from './random'

/**
 * An island, whole: ground, cover, and where everything is.
 *
 * Grown from one number and never changed afterwards. What changes in a match
 * - which pickups are gone, who is standing where - lives in ../rules/match,
 * so an island can be shared by a hundred matches and drawn once.
 */

export const MOODS = ['dusk', 'abyss', 'acid', 'frost'] as const
export type Mood = (typeof MOODS)[number]

export type Island = {
  seed: number
  code: string
  name: string
  land: Land
  mood: Mood
  ground: Ground
  covers: Cover[]
  nav: Nav
  spawns: Spot[]
  stands: Stand[]
  pads: Pad[]
}

export function growIsland(seed: number): Island {
  const random = seeded(Math.imul(seed + 1, 2654435761))
  const land = LANDS[Math.floor(random() * LANDS.length)]
  const mood = MOODS[Math.floor(random() * MOODS.length)]
  const ground = sampleGround(seed, land)
  const covers = placeCover(random, ground)
  const nav = buildNav(ground, covers)
  const things = placeThings(random, ground, covers, nav, mainland(nav))
  return { seed, code: islandCode(seed), name: islandName(seed, land), land, mood, ground, covers, nav, ...things }
}
