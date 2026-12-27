import type { Desk } from './desk'
import styles from './table.module.css'
import type { View } from './view'

export function Pops({ view, desk, who }: { view: View; desk: Desk; who: 'you' | 'them' }) {
  return (
    <span className={styles.pops} aria-hidden="true">
      {view.pops
        .filter((pop) => pop.who === who)
        .map((pop) => (
          <span
            key={pop.id}
            className={styles.pop}
            data-tone={pop.tone}
            // What was stopped goes off to the left, so it is never under what was not.
            style={{ '--lean': `${((pop.id * 37) % 60) - (pop.tone === 'block' ? 150 : 10)}px` } as React.CSSProperties}
            onAnimationEnd={() => desk.popped(pop.id)}
          >
            {pop.text}
          </span>
        ))}
    </span>
  )
}
