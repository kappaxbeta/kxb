import type { You } from '../rules/state'
import styles from './hud.module.css'

const HEART = 'M10 18L2 10Q-1 4 4 2q4-1 6 3 2-4 6-3 5 2 2 8z'

export function Hearts({ you }: { you: You }) {
  return (
    <p className={styles.hearts} role="img" aria-label={`${you.hp} of ${you.max} hearts${you.wrap ? ', wrapped' : ''}`} data-low={you.hp === 1 || undefined}>
      {Array.from({ length: you.max }, (_, index) => (
        <svg key={index} viewBox="-1 0 22 20" data-full={index < you.hp || undefined}>
          <path d={HEART} />
        </svg>
      ))}
      {you.wrap && <span className={styles.wrap}>+POP</span>}
      {you.fizzy && <span className={styles.wrap}>FIZZY</span>}
    </p>
  )
}
