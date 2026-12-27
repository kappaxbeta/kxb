import { ofKind } from '../cards'
import { some } from './random'
import { CROWD_FULL, HAND_MAX } from './state'
import type { Table } from './table'

/**
 * Damage, in both directions, and the crowd that watches it land on you.
 */

/** Hits the rival. Guard first, then health. */
export function hitThem(table: Table, n: number) {
  const { them } = table.run.fight
  const stopped = Math.min(them.guard, n)
  them.guard -= stopped
  const through = Math.min(them.hp, n - stopped)
  them.hp -= through
  table.note({ type: 'hit', who: 'them', n: through, stopped })
}

/** Health leaving you, by whatever road, and the crowd noticing. */
export function wound(table: Table, n: number) {
  const { you } = table.run.fight
  const lost = Math.min(you.hp, n)
  you.hp -= lost
  you.taken += lost
  you.pity += lost
  return lost
}

export function hitYou(table: Table, n: number) {
  const { you } = table.run.fight
  const stopped = Math.min(you.guard, n)
  you.guard -= stopped
  const through = wound(table, n - stopped)
  table.note({ type: 'hit', who: 'you', n: through, stopped })
  crowd(table)
}

/** Pity at its smallest size: enough damage, and somebody throws you a card. */
export function crowd(table: Table) {
  const { run } = table
  const { you, hand, used } = run.fight
  while (you.pity >= CROWD_FULL && you.hp > 0) {
    you.pity -= CROWD_FULL
    const [face] = some(run, ofKind('crowd'), 1)
    const card = { uid: run.next++, id: face.id }
    if (hand.length < HAND_MAX) hand.push(card)
    else used.push(card)
    table.note({ type: 'crowd', id: face.id })
  }
}
