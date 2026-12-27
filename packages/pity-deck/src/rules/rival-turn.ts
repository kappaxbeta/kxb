import { RIVALS, type Move, type Rival, type Turn } from '../rivals'
import { hitYou } from './blows'
import { shuffled } from './random'
import { LATE, type Run } from './state'
import type { Table } from './table'

export const rivalOf = (run: Run): Rival => run.foe ?? RIVALS[run.rung]

/** What the rival does when you end this turn. */
export function nextTurn(run: Run): Turn {
  const { turns } = rivalOf(run)
  return turns[run.fight.them.step % turns.length]
}

/** One hit of the rival's, after its hype and its guilt. */
export const theirHit = (run: Run, n: number) => Math.max(0, n + run.fight.them.hype - run.fight.them.guilt)

/** All the damage that is coming, before your guard. */
export function incoming(run: Run): number {
  return nextTurn(run).moves.reduce((sum, move) => sum + (move.do === 'hit' ? theirHit(run, move.n) * (move.times ?? 1) : 0), 0)
}

function make(table: Table, move: Move) {
  const { run } = table
  const { you, them } = run.fight
  switch (move.do) {
    case 'hit':
      for (let i = 0; i < (move.times ?? 1) && you.hp > 0; i++) hitYou(table, theirHit(run, move.n))
      return
    case 'guard':
      them.guard += move.n
      return table.note({ type: 'guard', who: 'them', n: move.n })
    case 'hype':
      them.hype += move.n
      return table.note({ type: 'hype', who: 'them', n: move.n })
    case 'static':
      you.static += move.n
      return table.note({ type: 'static', who: 'you', n: move.n })
    case 'heal': {
      const n = Math.min(move.n, them.max - them.hp)
      them.hp += n
      return table.note({ type: 'heal', who: 'them', n })
    }
    case 'junk':
      for (let i = 0; i < move.n; i++) run.fight.draw.push({ uid: run.next++, id: 'flyer' })
      run.fight.draw = shuffled(run, run.fight.draw)
      return table.note({ type: 'junk', n: move.n })
  }
}

/** The rival's whole turn. Either of you may be at no health when it is over. */
export function rivalTurn(table: Table) {
  const { run } = table
  const { you, them } = run.fight
  them.guard = 0
  if (them.static > 0) {
    const n = Math.min(them.hp, them.static)
    them.hp -= n
    them.static--
    table.note({ type: 'zap', who: 'them', n })
    if (them.hp <= 0) return
  }
  if (run.fight.turn >= LATE) {
    them.hype += 2
    table.note({ type: 'late' })
  }
  const turn = nextTurn(run)
  table.note({ type: 'move', name: turn.name })
  for (const move of turn.moves) {
    if (you.hp <= 0) return
    make(table, move)
  }
  them.step++
  them.guilt = Math.max(0, them.guilt - 1)
}
