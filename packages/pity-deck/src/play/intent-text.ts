import type { Move } from '../rivals'
import { theirHit, type Run } from '../rules'

/** What the rival does when you end the turn, with the real numbers in it. */
export function said(run: Run, move: Move): string {
  switch (move.do) {
    case 'hit': {
      const n = theirHit(run, move.n)
      return (move.times ?? 1) > 1 ? `Hits for ${n}, ${move.times === 2 ? 'twice' : `${move.times} times`}` : `Hits for ${n}`
    }
    case 'guard':
      return `Guards ${move.n}`
    case 'hype':
      return `Hits ${move.n} harder from now on`
    case 'static':
      return `Puts ${move.n} static on you`
    case 'heal':
      return `Heals ${move.n}`
    case 'junk':
      return `Slips ${move.n} flyer${move.n > 1 ? 's' : ''} into your deck`
  }
}
