import { faceOf, PITY_KINDS, type Kind } from '../cards'
import { act } from './run'
import { canPlay } from './perform'
import { giftNow } from './pity'
import { incoming } from './rival-turn'
import type { Run } from './state'

/**
 * Players for the tests: somebody sensible, and habits to give them.
 *
 * The sensible one looks one card ahead and likes damage, guard it will need
 * and things that last. It is not good, which is the point: what matters is
 * how much the rules help a middling player, not whether a perfect one wins.
 */
export interface Habits {
  /** Lies down as soon as this is true. */
  lieDown?: (run: Run) => boolean
  /** Swaps every pity offer for this, to see what the pity was worth. */
  takes?: (offer: string[], run: Run) => string | null
}

function standing(run: Run): number {
  const { you, them, hand } = run.fight
  if (them.hp <= 0 || run.stage.at === 'won' || run.stage.at === 'champion') return 1e6 + you.hp
  const coming = incoming(run)
  const need = Math.min(you.guard, coming)
  const lethal = coming - you.guard >= you.hp ? -400 : 0
  const fades = (n: number) => (n * (n + 1)) / 2
  return (
    -(them.hp + them.guard) * 1 +
    need * 1.05 +
    you.guard * 0.02 +
    you.hp * 1 +
    Math.min(fades(them.static), them.hp) * 0.75 +
    fades(them.guilt) * 0.5 +
    you.hype * 7 +
    you.nerve * 1.5 +
    hand.length * 1.6 +
    lethal
  )
}

export function botTurn(start: Run): Run {
  let run = start
  while (run.stage.at === 'fight') {
    let best: Run | null = null
    let bar = -Infinity
    const seen = new Set<string>()
    for (const card of run.fight.hand) {
      if (seen.has(card.id) || !canPlay(run, card.uid)) continue
      seen.add(card.id)
      const after = act(run, { do: 'play', uid: card.uid }, false).run
      // A card spent is a card fewer to hold, and that alone is no reason to keep it.
      const value = standing(after) + 1.7 + faceOf(card.id).cost * 1.5
      if (value > bar) {
        bar = value
        best = after
      }
    }
    if (!best || bar < standing(run)) break
    run = best
  }
  return run.stage.at === 'fight' ? act(run, { do: 'end' }, false).run : run
}

const RANK: Record<Kind, number> = { junk: -1, starter: 0, crowd: 0, plain: 1, sorry: 2, 'so-sorry': 3, heartbroken: 4 }

function choose(run: Run, habits: Habits): Run {
  const { stage } = run
  if (stage.at === 'won') {
    // A thin deck draws its good cards more often: throw out a starter once there is something better.
    const poor = run.deck.find((card) => card.id === 'poke') ?? run.deck.find((card) => card.id === 'flinch')
    if (poor && run.deck.length > 11) return act(run, { do: 'tidy', uid: poor.uid }, false).run
    return act(run, { do: 'take', id: stage.offer[0] }, false).run
  }
  if (stage.at === 'lost') {
    const id = habits.takes ? habits.takes(stage.offer, run) : stage.offer[0]
    return act(run, id ? { do: 'take', id } : { do: 'skip' }, false).run
  }
  return run
}

/** A whole run, start to finish. */
export function playOut(start: Run, habits: Habits = {}): Run {
  let run = start
  for (let guard = 0; guard < 5000; guard++) {
    if (run.stage.at === 'over' || run.stage.at === 'champion') return run
    if (run.stage.at !== 'fight') run = choose(run, habits)
    else if (habits.lieDown?.(run)) run = act(run, { do: 'lie-down' }, false).run
    else run = botTurn(run)
  }
  throw new Error('a run that does not end')
}

/** Lies down on the first turn wherever the card for it is at least this good. */
export const liesDownFor =
  (kind: Kind, spare = 1) =>
  (run: Run) =>
    run.dignity > spare && run.fight.turn === 1 && RANK[giftNow(run)] >= RANK[kind]

export const isPityKind = (kind: Kind) => (PITY_KINDS as readonly string[]).includes(kind)
