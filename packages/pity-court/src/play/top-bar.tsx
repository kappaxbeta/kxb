import { t } from '../german'
import type { Clerk } from './clerk'
import styles from './top-bar.module.css'
import type { View } from './view'

/** Which case this is, how long there is, and the two things that are not about the case. */
const PAGES: Record<View['phase'], string> = {
  lobby: '', charge: 'THE CHARGE', writing: 'EXCUSES, PLEASE', reading: 'EXHIBITS', voting: 'THE VOTE', verdict: 'THE VERDICT', done: 'COURT IS CLOSED',
}

export function TopBar({ view, muted, clerk, onPeople }: { view: View; muted: boolean; clerk: Clerk; onPeople: () => void }) {
  const timed = view.phase === 'writing' || view.phase === 'voting'
  return (
    <header className={styles.bar}>
      <p className={styles.title}>
        {view.phase !== 'done' && (
          <span>{t('CASE {n}/{all}', { n: view.no, all: view.of })}</span>
        )}
        <b>{t.any(PAGES[view.phase])}</b>
      </p>
      {timed && (
        <span className={styles.clock} role="timer" aria-label={t('Seconds left')} data-soon={view.left <= 10 || undefined}>
          {view.left}
        </span>
      )}
      <button type="button" onClick={onPeople}>
        {t('PEOPLE')}
      </button>
      <button type="button" aria-label={muted ? t('Sound on') : t('Sound off')} aria-pressed={muted} onClick={clerk.mute}>
        {muted ? t('MUTED') : t('SOUND')}
      </button>
    </header>
  )
}
