import { t } from '../german'
import { GUESTS, type GuestKind } from './guests'
import { buzzOf } from './income'
import { landOf, mayStand } from './land'
import { far } from './random'
import { GLITCH_EVERY, GLITCH_LONG, GLITCH_REACH, hourOf, REWIND_BY, REWIND_EVERY, toughness, type Cue, type Game, type Side } from './state'
import { refundOf, TOWERS, upgradeCost, type TowerKind } from './towers'

/** Everything a side can do. The computer has no others. */
export type Command =
  | { do: 'build'; kind: TowerKind; x: number; y: number }
  | { do: 'upgrade'; id: number }
  | { do: 'sell'; id: number }
  | { do: 'rewind' }
  | { do: 'send'; kind: GuestKind; gate: 0 | 1 }
  | { do: 'glitch'; x: number; y: number }
  | { do: 'quit' }

const MOST_GUESTS = 140
const BUILDS = new Set(['build', 'upgrade', 'sell', 'rewind'])

/**
 * Carries out a command, or says in a few words why not.
 *
 * Commands come over the wire from another person's machine, so everything in
 * one is checked here and not only where the button is.
 */
export function obey(game: Game, side: Side, what: Command, cues: Cue[]): string | null {
  if (game.winner !== null) return 'The night is over'
  if (what.do === 'quit') {
    game.winner = side === 0 ? 1 : 0
    cues.push({ type: 'over', winner: game.winner })
    return null
  }
  if (BUILDS.has(what.do) !== (side === 0)) return 'That is for the other side'
  switch (what.do) {
    case 'build':
      return build(game, what.kind, what.x, what.y, cues)
    case 'upgrade':
      return upgrade(game, what.id, cues)
    case 'sell':
      return sell(game, what.id, cues)
    case 'rewind':
      return rewind(game, cues)
    case 'send':
      return send(game, what.kind, what.gate, cues)
    case 'glitch':
      return glitch(game, what.x, what.y, cues)
    default:
      return 'Nobody knows how to do that'
  }
}

export function buildRefusal(game: Game, kind: TowerKind, x: number, y: number): string | null {
  if (!Object.hasOwn(TOWERS, kind)) return 'There is no such tower'
  if (!mayStand(landOf(game.seed), x, y)) return 'Nothing can stand there'
  if (game.towers.some((one) => one.x === x && one.y === y)) return 'Something stands there already'
  return game.coins < TOWERS[kind].cost ? 'Not enough coins' : null
}

function build(game: Game, kind: TowerKind, x: number, y: number, cues: Cue[]): string | null {
  const no = buildRefusal(game, kind, x, y)
  if (no) return no
  const { cost } = TOWERS[kind]
  game.coins -= cost
  game.tally.built += 1
  game.tally.spent += cost
  game.towers.push({ id: game.nextId, kind, x, y, level: 1, wait: 0.4, dark: 0, fallen: 0 })
  game.nextId += 1
  cues.push({ type: 'built', x, y, kind, level: 1 })
  return null
}

function upgrade(game: Game, id: number, cues: Cue[]): string | null {
  const tower = game.towers.find((one) => one.id === id)
  if (!tower) return 'It is not there any more'
  const cost = upgradeCost(tower.kind, tower.level)
  if (cost === null) return 'It does not get better than this'
  if (game.coins < cost) return 'Not enough coins'
  game.coins -= cost
  game.tally.spent += cost
  tower.level += 1
  cues.push({ type: 'built', x: tower.x, y: tower.y, kind: tower.kind, level: tower.level })
  return null
}

function sell(game: Game, id: number, cues: Cue[]): string | null {
  const index = game.towers.findIndex((one) => one.id === id)
  if (index < 0) return 'It is not there any more'
  const [tower] = game.towers.splice(index, 1)
  const coins = refundOf(tower.kind, tower.level)
  game.coins += coins
  cues.push({ type: 'sold', x: tower.x, y: tower.y, coins })
  return null
}

function rewind(game: Game, cues: Cue[]): string | null {
  if (game.tricks[0] > 0) return 'Still winding the tape'
  if (!game.guests.some((one) => one.along > 0)) return 'Nobody is on the road'
  game.tricks[0] = REWIND_EVERY
  for (const guest of game.guests) if (guest.along > 0) guest.along = Math.max(0, guest.along - REWIND_BY * GUESTS[guest.kind].feels)
  cues.push({ type: 'rewind' })
  return null
}

export function sendRefusal(game: Game, kind: GuestKind): string | null {
  if (!Object.hasOwn(GUESTS, kind)) return 'Nobody by that name'
  const { cost, from } = GUESTS[kind]
  if (from > Math.max(0, hourOf(game))) return t('Not before {n} AM', { n: from })
  if (game.hype < cost) return 'Not enough hype'
  return game.guests.length >= MOST_GUESTS ? 'The street is full' : null
}

function send(game: Game, kind: GuestKind, gate: 0 | 1, cues: Cue[]): string | null {
  const no = gate === 0 || gate === 1 ? sendRefusal(game, kind) : 'There is no such gate'
  if (no) return no
  const { cost, hp } = GUESTS[kind]
  game.hype -= cost
  game.buzz += buzzOf(game, cost)
  game.tally.sent += 1
  // In a line outside, not in one another's shoes.
  let along = -0.3
  for (const one of game.guests) if (one.gate === gate && one.along < 0.4) along = Math.min(along, one.along - 0.6)
  const full = Math.round(hp * toughness(game))
  game.guests.push({ id: game.nextId, kind, gate, along, hp: full, full })
  game.nextId += 1
  cues.push({ type: 'sent', gate, kind })
  return null
}

function glitch(game: Game, x: number, y: number, cues: Cue[]): string | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'Nothing there'
  if (game.tricks[1] > 0) return 'Still looking for the plug'
  const struck = game.towers.filter((one) => far(one.x, one.y, x, y) <= GLITCH_REACH)
  if (struck.length === 0) return 'No towers there'
  game.tricks[1] = GLITCH_EVERY
  for (const one of struck) one.dark = GLITCH_LONG
  cues.push({ type: 'glitch', x, y, towers: struck.length })
  return null
}
