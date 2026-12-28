import type { ReactNode } from 'react'
import { t } from '../german'
import styles from './pane.module.css'

/** A window from a computer that was thrown away in 1997: a title bar in two colours, and a cross that closes it. */
export function Pane({ title, onClose, children, className = '', label }: { title: string; onClose?: () => void; children: ReactNode; className?: string; label?: string }) {
  return (
    <section className={`${styles.pane} ${className}`} aria-label={label ?? title}>
      <header className={styles.bar}>
        <h2>{title}</h2>
        {onClose && (
          <button type="button" aria-label={t('Close')} onClick={onClose}>
            <svg viewBox="0 0 10 10" aria-hidden="true">
              <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        )}
      </header>
      <div className={styles.inside}>{children}</div>
    </section>
  )
}
