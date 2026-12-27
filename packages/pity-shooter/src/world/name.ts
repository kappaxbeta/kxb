import type { Land } from './land'
import { pick, seeded } from './random'

/** What an island is called. Out of the seed, like everything else about it, and never cheerful. */

const FEELING = [
  'SORRY',
  'TENDER',
  'LONELY',
  'GENTLE',
  'WISTFUL',
  'REGRET',
  'UNLUCKY',
  'CONSOLATION',
  'NEARLY',
  'SULKING',
  'FORGIVEN',
  'HEARTFELT',
] as const

const PLACE: Record<Land, readonly string[]> = {
  dunes: ['DUNES', 'DRIFTS', 'SWELLS'],
  mesas: ['STEPS', 'TERRACES', 'SHELVES'],
  craters: ['CRATERS', 'BOWLS', 'HOLLOWS'],
  shards: ['SHARDS', 'BLADES', 'TEETH'],
}

export function islandName(seed: number, land: Land): string {
  const random = seeded(Math.imul(seed + 19, 40503))
  return `${pick(random, FEELING)} ${pick(random, PLACE[land])}`
}
