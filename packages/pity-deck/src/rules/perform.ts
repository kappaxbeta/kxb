import { faceOf, type Amount, type Effect } from '../cards'
import { crowd, hitThem, wound } from './blows'
import { shuffled } from './random'
import { HAND_MAX, type Run } from './state'
import type { Table } from './table'

/** What an amount comes to right now. Hype is not in it; that belongs to the hit. */
export function worth(run: Run, amount: Amount): number {
  if (typeof amount === 'number') return amount
  const { you, them } = run.fight
  const of = {
    losses: run.losses,
    missing: you.max - you.hp,
    taken: you.taken,
    guilt: them.guilt,
    guard: you.guard,
  }[amount.of]
  return Math.floor(amount.base + amount.per * of)
}

export function drawCards(table: Table, n: number) {
  const { run } = table
  const { fight } = run
  for (let i = 0; i < n && fight.hand.length < HAND_MAX; i++) {
    if (fight.draw.length === 0) {
      if (fight.used.length === 0) break
      fight.draw = shuffled(run, fight.used)
      fight.used = []
      table.note({ type: 'shuffle' })
    }
    fight.hand.push(fight.draw.pop()!)
  }
  table.note({ type: 'draw' })
}

function perform(table: Table, effect: Effect) {
  const { run } = table
  const { you, them } = run.fight
  switch (effect.do) {
    case 'hit':
      for (let i = 0; i < (effect.times ?? 1) && them.hp > 0; i++) hitThem(table, Math.max(0, worth(run, effect.n) + you.hype))
      return
    case 'guard': {
      const n = worth(run, effect.n)
      you.guard += n
      return table.note({ type: 'guard', who: 'you', n })
    }
    case 'guilt':
      them.guilt += effect.n
      return table.note({ type: 'guilt', n: effect.n })
    case 'static':
      them.static += effect.n
      return table.note({ type: 'static', who: 'them', n: effect.n })
    case 'hype':
      you.hype += effect.n
      return table.note({ type: 'hype', who: 'you', n: effect.n })
    case 'heal': {
      const n = Math.min(effect.n, you.max - you.hp)
      you.hp += n
      return table.note({ type: 'heal', who: 'you', n })
    }
    case 'draw':
      return drawCards(table, effect.n)
    case 'nerve':
      you.nerve += effect.n
      return table.note({ type: 'nerve', n: effect.n })
    case 'hurt': {
      const n = wound(table, Math.min(effect.n, you.hp - 1))
      table.note({ type: 'hit', who: 'you', n, stopped: 0 })
      return crowd(table)
    }
  }
}

export function canPlay(run: Run, uid: number): boolean {
  if (run.stage.at !== 'fight') return false
  const card = run.fight.hand.find((one) => one.uid === uid)
  return card !== undefined && faceOf(card.id).cost <= run.fight.you.nerve
}

/** Plays a card out of the hand. The caller has asked `canPlay`. */
export function playCard(table: Table, uid: number) {
  const { fight } = table.run
  const at = fight.hand.findIndex((one) => one.uid === uid)
  const [card] = fight.hand.splice(at, 1)
  const face = faceOf(card.id)
  fight.you.nerve -= face.cost
  table.note({ type: 'play', id: card.id })
  for (const effect of face.effects) {
    if (fight.them.hp <= 0) break
    perform(table, effect)
  }
  // After its effects, so a card cannot draw itself back.
  if (!face.once) fight.played.push(card)
}
