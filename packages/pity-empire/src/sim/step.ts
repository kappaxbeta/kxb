import { think } from '../lords'
import { economy } from './economy'
import { conquer } from './conquest'
import { sail } from './fleets'
import { ground } from './ground'
import { drill } from './muster'
import { digging } from './rocks'
import { space } from './space'
import { DT, HZ, type Cue, type Game } from './state'

/** A tenth of a second, everywhere at once. The same game always takes the same step. */
export function step(game: Game): Cue[] {
  const cues: Cue[] = []
  if (game.winner !== null) return cues
  game.tick += 1
  sail(game, cues)
  digging(game, cues)
  for (const planet of game.planets) {
    for (const building of planet.buildings) {
      if (building.work <= 0) continue
      building.work = Math.max(0, building.work - DT)
      if (building.work === 0 && building.kind !== 'gate') cues.push({ type: 'built', planet: planet.id, owner: planet.owner, kind: building.kind, level: building.level })
    }
    if (planet.owner >= 0) drill(game, planet, cues)
    space(game, planet, cues)
    const landed = planet.troops.some((one) => one.owner !== planet.owner)
    const broken = ground(game, planet, cues)
    if (broken !== null) {
      conquer(game, planet, broken, cues)
      if (game.winner !== null) return cues
    } else if (landed && planet.owner >= 0 && !planet.troops.some((one) => one.owner !== planet.owner)) {
      cues.push({ type: 'repelled', planet: planet.id, owner: planet.owner, by: -1 })
    }
  }
  if (game.tick % HZ === 0) economy(game, cues)
  for (const empire of game.empires) if (empire.alive && (!empire.person || empire.away)) think(game, empire, cues)
  return cues
}

