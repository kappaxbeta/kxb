import { GUESTS } from './guests'
import { at, landOf, lengthOf, spotOn } from './land'
import { far } from './random'
import { DT, SORRY_AFTER, SYMPATHY, type Cue, type Game, type Guest, type Tower } from './state'
import { reachOf, TOWERS } from './towers'

/** Where everybody is this step, worked out once. Whoever is still queueing outside is not in it. */
export type Seen = { guest: Guest; x: number; y: number; left: number; flies: boolean }

export function look(game: Game): Seen[] {
  const land = landOf(game.seed)
  return game.guests.flatMap((guest) => {
    if (guest.along < 0) return []
    const flies = GUESTS[guest.kind].flies === true
    const [x, y] = spotOn(land, guest.gate, guest.along, flies)
    return [{ guest, x, y, left: lengthOf(land, guest.gate, flies) - guest.along, flies }]
  })
}

export const reachOfTower = (game: Game, tower: Tower): number => reachOf(tower.kind, tower.level, landOf(game.seed).ground[at(tower.x, tower.y)] === 'glow')

/** Every tower that is awake and ready takes its shot. */
export function shoot(game: Game, seen: Seen[], cues: Cue[]): void {
  for (const tower of game.towers) {
    if (tower.dark > 0) {
      tower.dark = Math.max(0, tower.dark - DT)
      continue
    }
    tower.wait = Math.max(0, tower.wait - DT)
    if (tower.wait > 0) continue
    const rule = TOWERS[tower.kind]
    const reach = reachOfTower(game, tower)
    const close = seen.filter((one) => one.guest.hp > 0 && (rule.air || !one.flies) && far(one.x, one.y, tower.x, tower.y) <= reach)
    if (close.length === 0) continue
    tower.wait = rule.every
    const hurt = rule.hurt[tower.level - 1]
    const struck = rule.round ? close : rule.jumps ? chain(seen, first(close), rule.jumps[tower.level - 1]) : [rule.pierce ? biggest(close) : first(close)]
    struck.forEach((one, jump) => strike(game, tower, one, rule.jumps ? hurt * (1 - jump * 0.12) : hurt, cues))
    cues.push({ type: 'hit', tower: tower.id, kind: tower.kind, guests: struck.map((one) => one.guest.id) })
  }
}

/** Whoever is nearest the door. */
const first = (close: Seen[]): Seen => close.reduce((best, one) => (one.left < best.left ? one : best))
const biggest = (close: Seen[]): Seen => close.reduce((best, one) => (one.guest.hp > best.guest.hp ? one : best))

function chain(seen: Seen[], start: Seen, jumps: number): Seen[] {
  const struck = [start]
  for (let left = jumps; left > 0; left -= 1) {
    const last = struck[struck.length - 1]
    let next: Seen | null = null
    let near = 1.9
    for (const one of seen) {
      const away = far(one.x, one.y, last.x, last.y)
      if (one.guest.hp <= 0 || struck.includes(one) || away >= near) continue
      near = away
      next = one
    }
    if (!next) break
    struck.push(next)
  }
  return struck
}

function strike(game: Game, tower: Tower, { guest, x, y }: Seen, hurt: number, cues: Cue[]): void {
  const { armour, worth } = GUESTS[guest.kind]
  guest.hp -= TOWERS[tower.kind].pierce ? hurt : Math.max(hurt * 0.25, hurt - armour)
  if (guest.hp > 0) return
  tower.fallen += 1
  game.coins += worth
  game.tally.fallen += 1
  cues.push({ type: 'fallen', x, y, kind: guest.kind, worth })
  game.sorry += 1
  if (game.sorry < SORRY_AFTER) return
  // Fourteen people, and not one of them got to see the tower.
  game.sorry = 0
  game.hype += SYMPATHY
  game.tally.pitied += 1
  cues.push({ type: 'pity', side: 1, amount: SYMPATHY })
}
