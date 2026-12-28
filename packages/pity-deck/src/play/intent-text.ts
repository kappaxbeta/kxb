import type { Move } from '../rivals'
import { theirHit, type Run } from '../rules'
import { t } from '../german'

/** What the rival does when you end the turn, with the real numbers in it. */
export function said(run: Run, move: Move): string {
  switch (move.do) {
    case 'hit': {
      const n = theirHit(run, move.n)
      const times = move.times ?? 1
      return times > 2 ? t('Hits for {n}, {times} times', { n, times }) : times === 2 ? t('Hits for {n}, twice', { n }) : t('Hits for {n}', { n })
    }
    case 'guard':
      return t('Guards {n}', move)
    case 'hype':
      return t('Hits {n} harder from now on', move)
    case 'static':
      return t('Puts {n} static on you', move)
    case 'heal':
      return t('Heals {n}', move)
    case 'junk':
      return move.n > 1 ? t('Slips {n} flyers into your deck', move) : t('Slips 1 flyer into your deck')
  }
}
