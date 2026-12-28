import type { Run } from '../rules'
import { t } from '../german'
import styles from './table.module.css'

/** One line for somebody who has never seen this, gone by the second rival. */
function hintFor(run: Run): string | null {
  if (run.stage.at !== 'fight' || run.rung > 0) return null
  const { turn, you, hand } = run.fight
  if (run.tries > 1) return t('Same rival, better deck. That is how this works.')
  if (turn === 1 && you.nerve === 3) return t('Play a card: click it, or tap it twice, or drag it up.')
  if (turn === 1 && you.nerve > 0 && hand.length > 0) return t('You get 3 nerve a turn. Flinch before a big hit.')
  if (turn === 1) return t('Out of nerve. End the turn and see what happens.')
  if (turn === 2) return t('Getting hit fills the crowd’s pity. Full, they throw you a card.')
  if (turn === 3) return t('Losing is fine. Losing is how you get the good cards.')
  return null
}

export function Hint({ run }: { run: Run }) {
  const hint = hintFor(run)
  return hint ? <p className={styles.hint}>{hint}</p> : null
}
