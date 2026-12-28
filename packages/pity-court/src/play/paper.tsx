import type { ReactNode } from 'react'
import { t } from '../german'
import styles from './paper.module.css'

/** A sheet of court paper: what somebody said, typed out, with a letter stamped on it. */
export function Paper({ letter, big, children, foot }: { letter: string; big?: boolean; children: ReactNode; foot?: ReactNode }) {
  return (
    <article className={styles.paper} data-big={big || undefined}>
      <span className={styles.stamp}>{t('EXHIBIT {letter}', { letter })}</span>
      <div className={styles.said}>{children}</div>
      {foot}
    </article>
  )
}

/** What stands on the sheet, or that this screen was asked not to show it. */
export const Said = ({ text }: { text: string | null }) => (text === null ? <i>{t('Hidden by you.')}</i> : <>{text}</>)
