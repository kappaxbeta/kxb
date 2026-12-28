import { t } from '../german'
import { TOWERS } from '../sim'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { Pane } from './pane'
import type { View } from './view'

/** One tower: what it is, what the next level costs, and what it would fetch. */
export function TowerCard({ tower, desk }: { tower: NonNullable<View['chosen']>; desk: Desk }) {
  const rule = TOWERS[tower.kind]
  return (
    <Pane title={`${t.any(rule.name)} ${'★'.repeat(tower.level)}`} label={t('{name}, level {n}', { name: t.any(rule.name), n: tower.level })} onClose={() => desk.choose(null)} className={styles.card}>
      <p>{t.any(rule.does)}</p>
      <p className={styles.quiet}>{tower.fallen === 1 ? t('1 guest sent home') : t('{n} guests sent home', { n: tower.fallen })}</p>
      <div className={styles.deals}>
        <button type="button" className={styles.main} disabled={!tower.can} onClick={() => desk.upgrade()}>
          {tower.more === null ? t('AS GOOD AS IT GETS') : t('UPGRADE {n}', { n: tower.more })}
        </button>
        <button type="button" onClick={() => desk.sell()}>
          {t('SELL {n}', { n: tower.refund })}
        </button>
      </div>
    </Pane>
  )
}
