import { obey, sendRefusal } from '../sim/commands'
import { reachOfTower } from '../sim/fight'
import { GUESTS, type GuestKind } from '../sim/guests'
import { hypeRoom } from '../sim/income'
import { landOf, spotOn } from '../sim/land'
import { far, roll } from '../sim/random'
import { GLITCH_REACH, hourOf, type Cue, type Game, type Guest } from '../sim/state'
import { TOWERS } from '../sim/towers'

/**
 * The Promoter: the computer's sender.
 *
 * A trickle for the first hour, because sending early pays for later; after
 * that it saves up and sends a crowd that has thought about what is standing
 * there. `mood` on its chair is how much hype it is waiting for.
 */
export function send(game: Game, cues: Cue[]): void {
  const chair = game.chairs[1]
  const { level } = chair
  if (game.tricks[1] <= 0) unplug(game, cues)
  if (hourOf(game) < 1) {
    if (roll(game) < (level === 'mild' ? 0.35 : 0.6)) obey(game, 1, { do: 'send', kind: roll(game) < 0.45 ? 'skater' : 'mannequin', gate: roll(game) < 0.5 ? 0 : 1 }, cues)
    return
  }
  if (chair.mood <= 0) chair.mood = hypeRoom(game) * (0.5 + roll(game) * 0.45)
  if (game.hype < chair.mood) {
    if (level !== 'grim' && roll(game) < 0.12) obey(game, 1, { do: 'send', kind: 'skater', gate: roll(game) < 0.5 ? 0 : 1 }, cues)
    return
  }
  chair.mood = 0
  const gate = weaker(game)
  for (const kind of guestList(game)) obey(game, 1, { do: 'send', kind, gate }, cues)
}

/** What to spend a full room on, front of the line first. */
function guestList(game: Game): GuestKind[] {
  const can = (kind: GuestKind) => sendRefusal(game, kind) === null
  const blind = game.towers.filter((one) => !TOWERS[one.kind].air).length / Math.max(1, game.towers.length)
  const sharp = game.towers.filter((one) => TOWERS[one.kind].pierce).length / Math.max(1, game.towers.length)
  let left = game.hype
  const list: GuestKind[] = []
  const add = (kind: GuestKind, most: number) => {
    for (let count = 0; count < most && can(kind) && left >= GUESTS[kind].cost; count += 1) {
      list.push(kind)
      left -= GUESTS[kind].cost
    }
  }
  const plan = roll(game)
  if (plan < 0.22 + blind * 0.6) add('dolphin', 20)
  else if (plan < 0.8) {
    if (roll(game) < 0.6) add('manager', 1)
    add('limo', sharp > 0.3 ? 1 : 3)
    add('sax', 2)
    add('mannequin', 8)
  } else add('skater', 14)
  add('mannequin', 20)
  add('skater', 30)
  return list
}

/** The gate whose road has less pointed at it. */
function weaker(game: Game): 0 | 1 {
  if (game.chairs[1].level === 'mild') return roll(game) < 0.5 ? 0 : 1
  const land = landOf(game.seed)
  const guard = ([0, 1] as const).map((gate) => {
    const own = land.roads[gate].cells.slice(0, land.shared[gate])
    return game.towers.reduce((sum, one) => {
      const reach = reachOfTower(game, one)
      return sum + own.filter(([x, y]) => far(x, y, one.x, one.y) <= reach).length * TOWERS[one.kind].cost * one.level
    }, 0)
  })
  if (roll(game) < 0.2) return guard[0] < guard[1] ? 1 : 0
  return guard[0] < guard[1] ? 0 : 1
}

/** Pulls the plug on the most expensive corner, once a crowd is walking into it. */
function unplug(game: Game, cues: Cue[]): void {
  const land = landOf(game.seed)
  const spots = game.guests.flatMap((guest) => (guest.along > 0 ? [soon(guest)] : []))
  let [top, where] = [0, null as [number, number] | null]
  for (const tower of game.towers) {
    const near = game.towers.filter((one) => far(one.x, one.y, tower.x, tower.y) <= GLITCH_REACH)
    const crowd = spots.filter(([x, y]) => far(x, y, tower.x, tower.y) <= 3).length
    const worth = crowd * near.reduce((sum, one) => sum + TOWERS[one.kind].cost * one.level, 0)
    if (crowd >= 3 && worth > top) [top, where] = [worth, [tower.x, tower.y]]
  }
  if (where) obey(game, 1, { do: 'glitch', x: where[0], y: where[1] }, cues)

  function soon({ kind, gate, along }: Guest): [number, number] {
    return spotOn(land, gate, along + GUESTS[kind].pace * 1.5, GUESTS[kind].flies === true)
  }
}
