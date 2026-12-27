import { faceOf, isPity, ofKind, STARTING_DECK } from '../cards'
import { RIVALS, type Rival } from '../rivals'
import { canPlay, drawCards, playCard } from './perform'
import { bruised, pityOffer, sorryNow } from './pity'
import { shuffled, some } from './random'
import { rivalOf, rivalTurn } from './rival-turn'
import { copy, DIGNITY, HAND, HEALTH, NERVE, type Command, type Fight, type Run } from './state'
import { Table, type Beat } from './table'

/**
 * A run from the first rival to the last: which fight is on, what a win or a
 * loss does to it, and the one door every command goes through (`act`).
 */

function freshFight(run: Run): Fight {
  return {
    turn: 1,
    you: { hp: HEALTH, max: HEALTH, guard: 0, hype: 0, static: 0, nerve: NERVE, taken: 0, pity: 0 },
    them: { hp: run.left, max: rivalOf(run).health, guard: 0, hype: 0, guilt: 0, static: 0, step: 0 },
    draw: shuffled(run, run.deck),
    hand: [],
    used: [],
    played: [],
  }
}

function startFight(table: Table) {
  const { run } = table
  run.stage = { at: 'fight' }
  run.tries++
  run.fight = freshFight(run)
  table.note({ type: 'fight' })
  drawCards(table, HAND)
}

/** What is different about a fight that is not part of a run: who it is against, and what you bring. */
export interface Terms {
  foe?: Rival
  losses?: number
  starters?: readonly string[]
}

/** A new run. `keepsakes` are the cards earlier runs were allowed to keep. */
export function begin(seed: number, keepsakes: readonly string[] = [], { foe, losses = 0, starters = STARTING_DECK }: Terms = {}): Run {
  const run: Run = {
    v: 1,
    seed,
    dice: seed >>> 0,
    next: 1,
    deck: [],
    rung: 0,
    left: (foe ?? RIVALS[0]).health,
    tries: 0,
    dignity: DIGNITY,
    losses,
    stage: { at: 'fight' },
    fight: null as unknown as Fight,
    ...(foe ? { foe } : {}),
  }
  run.deck = [...starters, ...keepsakes].map((id) => ({ uid: run.next++, id }))
  startFight(new Table(run, false))
  return run
}

function won(table: Table) {
  const { run } = table
  table.note({ type: 'won' })
  if (run.rung === RIVALS.length - 1) {
    run.stage = { at: 'champion' }
    return table.note({ type: 'champion' })
  }
  run.stage = { at: 'won', offer: some(run, ofKind('plain'), 3).map((face) => face.id) }
  table.note({ type: 'offer' })
}

export function lost(table: Table, lay: boolean) {
  const { run } = table
  run.dignity--
  run.losses++
  // Before the offer goes up, so a screen can show the falling over by itself.
  table.note({ type: 'lost', lay })
  if (run.dignity <= 0) {
    // Not the starters: nobody keeps a Poke to remember somebody by.
    const worthKeeping = [...new Set(run.deck.map((card) => card.id))].filter((id) => faceOf(id).kind !== 'starter')
    const pity = worthKeeping.filter((id) => isPity(faceOf(id).kind))
    run.stage = { at: 'over', offer: some(run, pity.length >= 3 ? pity : worthKeeping, 3), kept: null }
    return table.note({ type: 'over' })
  }
  run.stage = { at: 'lost', sorry: sorryNow(run), offer: pityOffer(run) }
  run.left = bruised(run)
  table.note({ type: 'offer' })
}

/** Whether somebody is down, and what follows if so. */
function settled(table: Table): boolean {
  const { you, them } = table.run.fight
  if (them.hp <= 0) won(table)
  else if (you.hp <= 0) lost(table, false)
  else return false
  return true
}

/** Everything played and everything left over goes on the used pile, but for what stays in the hand. */
export function clearTable(fight: Fight) {
  const stays = fight.hand.filter((card) => faceOf(card.id).keeps)
  fight.used.push(...fight.played, ...fight.hand.filter((card) => !faceOf(card.id).keeps))
  fight.played = []
  fight.hand = stays
}

function endTurn(table: Table) {
  const { fight } = table.run
  clearTable(fight)
  rivalTurn(table)
  if (settled(table)) return

  const { you } = fight
  fight.turn++
  you.guard = 0
  you.nerve = NERVE
  table.note({ type: 'turn' })
  if (you.static > 0) {
    const n = Math.min(you.hp, you.static)
    you.hp -= n
    you.taken += n
    you.pity += n
    you.static--
    table.note({ type: 'zap', who: 'you', n })
    if (settled(table)) return
  }
  drawCards(table, HAND)
}

/** On to the next rival after a win, or back to the same one after a loss. */
function onward(table: Table) {
  const { run } = table
  if (run.stage.at === 'won') {
    run.rung++
    run.left = rivalOf(run).health
    run.tries = 0
  }
  startFight(table)
}

function carryOut(table: Table, command: Command) {
  const { run } = table
  const { stage } = run
  switch (command.do) {
    case 'play':
      if (!canPlay(run, command.uid)) return
      playCard(table, command.uid)
      settled(table)
      return
    case 'end':
      if (stage.at === 'fight') endTurn(table)
      return
    case 'lie-down':
      if (stage.at === 'fight') lost(table, true)
      return
    case 'take':
      if (!('offer' in stage) || !stage.offer.includes(command.id)) return
      if (stage.at === 'over') {
        if (stage.kept) return
        run.stage = { ...stage, kept: command.id }
        return table.note({ type: 'took', id: command.id })
      }
      run.deck.push({ uid: run.next++, id: command.id })
      table.note({ type: 'took', id: command.id })
      return onward(table)
    case 'tidy':
      if (stage.at !== 'won' || !run.deck.some((card) => card.uid === command.uid)) return
      run.deck = run.deck.filter((card) => card.uid !== command.uid)
      return onward(table)
    case 'skip':
      if (stage.at === 'won' || stage.at === 'lost') onward(table)
  }
}

/**
 * One command, on a copy. What comes back is the run after it and everything
 * that happened on the way. A command that makes no sense right now changes
 * nothing.
 */
export function act(before: Run, command: Command, listening = true): { run: Run; beats: Beat[] } {
  const table = new Table(copy(before), listening)
  carryOut(table, command)
  return { run: table.run, beats: table.beats }
}
