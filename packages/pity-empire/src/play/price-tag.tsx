import styles from './hud.module.css'
import { GoodIcon } from './icons'
import type { Cost } from './view'

/** What something costs, with whatever there is too little of in red. */
export function PriceTag({ cost }: { cost: Cost }) {
  return (
    <span className={styles.price}>
      {cost.map(({ good, amount, short }) => (
        <span key={good} data-short={short || undefined} aria-label={`${amount} ${good}${short ? ', not enough' : ''}`}>
          <GoodIcon good={good} size={12} /> {amount}
        </span>
      ))}
    </span>
  )
}
