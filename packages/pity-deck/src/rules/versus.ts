import type { Rival } from '../rivals'
import { drawCards } from './perform'
import { act, begin, clearTable, lost } from './run'
import { copy, HAND, HEALTH, LATE, NERVE, type Run } from './state'
import { Table, type Beat } from './table'

/**
 * Two people with a deck each, one turn after the other.
 *
 * Everything on a turn is the ordinary game: you play cards at a rival whose
 * health and guard are the other person's. The rival's own moves are what is
 * missing, because the other person makes them, with their cards, on their
 * screen. So each side keeps a run of its own, and whoever's turn it is says
 * how both of them stand. The other believes it: only one of the two is ever
 * changing anything.
 */
export interface Side {
  hp: number
  max: number
  guard: number
  hype: number
  static: number
  /** Taken off every hit this one makes. */
  guilt: number
}
export interface Match {
  run: Run
  /** Guilt on you. A run only knows about the rival's; on your own turn it is in your hype. */
  guilt: number
  /** How many turns are over. Both sides count the same ones. */
  round: number
  mine: boolean
}
export interface Stand {
  round: number
  me: Side
  them: Side
}

const person = (name: string): Rival => ({
  id: 'person', name, act: 2, health: HEALTH, turns: [{ name: '', moves: [] }],
  talk: { hello: '', again: '', low: '', beaten: '', sorry: ['', '', ''] },
})

export function meet(seed: number, name: string, keepsakes: readonly string[], losses: number, first: boolean, starters?: readonly string[]): Match {
  return { run: begin(seed, keepsakes, { foe: person(name), losses, starters }), guilt: 0, round: 0, mine: first }
}

/** How both stand, for the other side to hear. */
export function standing({ run, guilt, round, mine }: Match): Stand {
  const { you, them } = run.fight
  return {
    round,
    me: { hp: you.hp, max: you.max, guard: you.guard, hype: you.hype + (mine ? guilt : 0), static: you.static, guilt },
    them: { hp: them.hp, max: them.max, guard: them.guard, hype: them.hype, static: them.static, guilt: them.guilt },
  }
}

export function lay(match: Match, uid: number): { match: Match; beats: Beat[] } {
  if (!match.mine) return { match, beats: [] }
  const { run, beats } = act(match.run, { do: 'play', uid })
  return { match: { ...match, run }, beats }
}

/** The end of your turn. */
export function pass(match: Match): Match {
  if (!match.mine || match.run.stage.at !== 'fight') return match
  const run = copy(match.run)
  clearTable(run.fight)
  run.fight.you.hype += match.guilt
  return { run, guilt: Math.max(0, match.guilt - 1), round: match.round + 1, mine: false }
}

/** What the other side says, seen from here. Heard while it is their turn, and at the end of it. */
export function hear(match: Match, said: Stand): { match: Match; beats: Beat[] } {
  // Out of turn, or old news.
  if (match.mine || said.round < match.round || said.round > match.round + 1 || match.run.stage.at !== 'fight') return { match, beats: [] }
  const table = new Table(copy(match.run))
  const { run } = table
  const { you, them } = run.fight
  you.taken += Math.max(0, you.hp - said.them.hp)
  Object.assign(you, { hp: Math.min(said.them.hp, you.max), guard: said.them.guard, hype: said.them.hype, static: said.them.static })
  Object.assign(them, said.me)
  let next: Match = { ...match, run, guilt: said.them.guilt }
  if (you.hp <= 0) lost(table, false)
  else if (them.hp <= 0) winner(table)
  else if (said.round > match.round) next = { ...next, round: said.round, mine: true, guilt: start(table, next.guilt, said.round) }
  return { match: { ...next, run: table.run }, beats: table.beats }
}

/** They fell over by themselves, on static. It counts. */
function winner(table: Table) {
  table.run.stage = { at: 'won', offer: [] }
  table.note({ type: 'won' })
}

function start(table: Table, guilt: number, round: number): number {
  const { fight } = table.run
  const { you } = fight
  you.guard = 0
  you.nerve = NERVE
  if (round > 1) fight.turn++
  if (fight.turn >= LATE) {
    you.hype += 2
    table.note({ type: 'late' })
  }
  you.hype -= guilt
  table.note({ type: 'turn' })
  if (you.static > 0) {
    const n = Math.min(you.hp, you.static)
    you.hp -= n
    you.taken += n
    you.static--
    table.note({ type: 'zap', who: 'you', n })
    if (you.hp <= 0) {
      lost(table, false)
      return guilt
    }
  }
  // Whoever goes second has had a hand since the beginning.
  if (fight.hand.length < HAND && round > 1) drawCards(table, HAND)
  return guilt
}
