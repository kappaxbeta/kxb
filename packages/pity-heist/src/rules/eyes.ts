import { clear, type Night, type Spot } from '../night'
import type { Guard, Heist, Thief } from './heist'

/** What one thief is shown of the guards: what they could really see, or, for Eyes, everything nearby. */
const NEAR = 13
const LOOK = 11
/** Tiles of a round that Eyes sees ahead of a guard. */
const AHEAD = 9

export function shows(heist: Heist, night: Night, thief: Thief, guard: Guard): boolean {
  const far = Math.sqrt((guard.x - thief.x) ** 2 + (guard.y - thief.y) ** 2)
  if (guard.whom === thief.id) return true
  if (thief.jobs.includes('eyes') && far < NEAR) return true
  return far < LOOK && clear(night.plan, thief.x, thief.y, guard.x, guard.y, (door) => !heist.doors[door].open)
}

/** Where a guard is about to walk, for Eyes; nothing for anybody else. */
export function ahead(night: Night, thief: Thief, guard: Guard, index: number): Spot[] {
  if (!thief.jobs.includes('eyes') || guard.mind !== 'round') return []
  const far = Math.sqrt((guard.x - thief.x) ** 2 + (guard.y - thief.y) ** 2)
  if (far >= NEAR) return []
  const { path } = night.rounds[index]
  return Array.from({ length: Math.min(AHEAD, path.length) }, (_, step) => path[(guard.step + step) % path.length])
}
