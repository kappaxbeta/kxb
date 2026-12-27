import type { Seen } from './fight'
import { reachOfTower } from './fight'
import { GUESTS, HEAL_REACH } from './guests'
import { landOf, lengthOf } from './land'
import { far } from './random'
import { CONDOLENCES, DT, type Cue, type Game } from './state'
import { TOWERS } from './towers'

/** Everybody takes a step, slower where something cold stands, and the saxophones play. */
export function walk(game: Game, seen: Seen[], cues: Cue[]): void {
  const land = landOf(game.seed)
  const cold = game.towers.flatMap((tower) => {
    const slows = TOWERS[tower.kind].slows
    return slows && tower.dark <= 0 ? [{ x: tower.x, y: tower.y, reach: reachOfTower(game, tower), by: slows[tower.level - 1] }] : []
  })
  const slowed = new Map<number, number>()
  for (const one of seen) {
    let by = 0
    for (const tower of cold) if (tower.by > by && far(one.x, one.y, tower.x, tower.y) <= tower.reach) by = tower.by
    if (by > 0) slowed.set(one.guest.id, by * GUESTS[one.guest.kind].feels)
    const { heals } = GUESTS[one.guest.kind]
    if (!heals) continue
    // The song gets better as the night does, or nobody would hear it at 5 AM.
    const much = heals * (one.guest.full / GUESTS[one.guest.kind].hp) * DT
    for (const other of seen) {
      if (other === one || other.guest.kind === 'sax' || far(other.x, other.y, one.x, one.y) > HEAL_REACH) continue
      other.guest.hp = Math.min(other.guest.full, other.guest.hp + much)
    }
  }
  for (const guest of game.guests) {
    const rule = GUESTS[guest.kind]
    guest.along += rule.pace * (1 - (slowed.get(guest.id) ?? 0)) * DT
    if (guest.along < lengthOf(land, guest.gate, rule.flies === true)) continue
    guest.hp = 0
    const bite = Math.min(game.lights, rule.bite)
    game.lights -= bite
    game.sorry = 0
    game.tally.through += 1
    cues.push({ type: 'through', kind: guest.kind, bite })
    if (game.lights <= 0) return
    // They feel terrible about it, and leave something at the desk.
    const amount = CONDOLENCES * bite
    game.coins += amount
    cues.push({ type: 'pity', side: 0, amount })
  }
}
