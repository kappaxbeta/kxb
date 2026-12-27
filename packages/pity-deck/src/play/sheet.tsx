import type { ReactNode } from 'react'
import styles from './screens.module.css'

/** What every screen over the table is: a headline, a line under it, and whatever it is about. */
export function Sheet({ title, tone, children }: { title: string; tone: 'lost' | 'won' | 'plain'; children: ReactNode }) {
  return (
    <div className={styles.veil}>
      <section className={styles.sheet} data-tone={tone} role="dialog" aria-modal="true" aria-label={title}>
        <h2 className={styles.title}>{title}</h2>
        {children}
      </section>
    </div>
  )
}
