import type { ReactNode } from 'react'
import { t } from '../german'
import styles from './window.module.css'

/** A window out of the computer the village lives in. */
export function Window({ title, onClose, children, className = '', foot }: { title: string; onClose?: () => void; children: ReactNode; className?: string; foot?: ReactNode }) {
  return (
    <section className={`${styles.window} ${className}`} aria-label={title}>
      <header className={styles.bar}>
        <h2>{title}</h2>
        {onClose && (
          <button type="button" className={styles.close} onClick={onClose} aria-label={t('Close')}>
            ×
          </button>
        )}
      </header>
      <div className={styles.body}>{children}</div>
      {foot && <footer className={styles.foot}>{foot}</footer>}
    </section>
  )
}
