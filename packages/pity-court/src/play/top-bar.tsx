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
          <span>
            CASE {view.no}/{view.of}
          </span>
        )}
        <b>{PAGES[view.phase]}</b>
      </p>
      {timed && (
        <span className={styles.clock} role="timer" aria-label="Seconds left" data-soon={view.left <= 10 || undefined}>
          {view.left}
        </span>
      )}
      <button type="button" onClick={onPeople}>
        PEOPLE
      </button>
      <button type="button" aria-label={muted ? 'Sound on' : 'Sound off'} aria-pressed={muted} onClick={clerk.mute}>
        {muted ? 'MUTED' : 'SOUND'}
      </button>
    </header>
  )
}
