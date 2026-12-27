import { TOWERS } from '../sim'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { Pane } from './pane'
import type { View } from './view'

/** One tower: what it is, what the next level costs, and what it would fetch. */
export function TowerCard({ tower, desk }: { tower: NonNullable<View['chosen']>; desk: Desk }) {
  const rule = TOWERS[tower.kind]
  return (
    <Pane title={`${rule.name} ${'★'.repeat(tower.level)}`} label={`${rule.name}, level ${tower.level}`} onClose={() => desk.choose(null)} className={styles.card}>
      <p>{rule.does}</p>
      <p className={styles.quiet}>{tower.fallen === 1 ? '1 guest sent home' : `${tower.fallen} guests sent home`}</p>
      <div className={styles.deals}>
        <button type="button" className={styles.main} disabled={!tower.can} onClick={() => desk.upgrade()}>
          {tower.more === null ? 'AS GOOD AS IT GETS' : `UPGRADE ${tower.more}`}
        </button>
        <button type="button" onClick={() => desk.sell()}>
          SELL {tower.refund}
        </button>
      </div>
    </Pane>
  )
}
