import { incoming, nextTurn, type Run } from '../rules'
import { said } from './intent-text'
import styles from './table.module.css'
import { t } from '../german'

export function Intent({ run }: { run: Run }) {
  const turn = nextTurn(run)
  const through = Math.max(0, incoming(run) - run.fight.you.guard)
  return (
    <div className={styles.intent} data-deadly={through >= run.fight.you.hp || undefined}>
      <span className={styles.intentName}>{t('NEXT: {turn}', { turn: t.any(turn.name).toUpperCase() })}</span>
      {turn.moves.map((move, i) => (
        <span key={i} className={styles.intentLine}>
          {said(run, move)}
        </span>
      ))}
    </div>
  )
}
