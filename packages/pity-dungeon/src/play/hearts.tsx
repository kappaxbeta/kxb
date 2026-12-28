import type { You } from '../rules/state'
import styles from './hud.module.css'
import { t } from '../german'

const HEART = 'M10 18L2 10Q-1 4 4 2q4-1 6 3 2-4 6-3 5 2 2 8z'

export function Hearts({ you }: { you: You }) {
  return (
    <p className={styles.hearts} role="img" aria-label={you.wrap ? t('{n} of {all} hearts, wrapped', { n: you.hp, all: you.max }) : t('{n} of {all} hearts', { n: you.hp, all: you.max })} data-low={you.hp === 1 || undefined}>
      {Array.from({ length: you.max }, (_, index) => (
        <svg key={index} viewBox="-1 0 22 20" data-full={index < you.hp || undefined}>
          <path d={HEART} />
        </svg>
      ))}
      {you.wrap && <span className={styles.wrap}>{t('+POP')}</span>}
      {you.fizzy && <span className={styles.wrap}>{t('FIZZY')}</span>}
    </p>
  )
}
