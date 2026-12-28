import { t } from '../german'
import styles from './hud.module.css'
import { GoodIcon } from './icons'
import type { Cost } from './view'

/** What something costs, with whatever there is too little of in red. */
export function PriceTag({ cost }: { cost: Cost }) {
  return (
    <span className={styles.price}>
      {cost.map(({ good, amount, short }) => (
        <span key={good} data-short={short || undefined} aria-label={short ? t('{n} {good}, not enough', { n: amount, good: t(good) }) : t('{n} {good}', { n: amount, good: t(good) })}>
          <GoodIcon good={good} size={12} /> {amount}
        </span>
      ))}
    </span>
  )
}
