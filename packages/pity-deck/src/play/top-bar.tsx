import { RIVALS } from '../rivals'
import { DIGNITY } from '../rules'
import type { Desk } from './desk'
import styles from './table.module.css'
import type { View } from './view'

/** Dignity, how far up you are, and the three small buttons. */
export function TopBar({ view, desk }: { view: View; desk: Desk }) {
  const { run, muted } = view
  return (
    <header className={styles.top}>
      <span className={styles.dignity} role="img" aria-label={`Dignity: ${run.dignity} of ${DIGNITY}`} title="Dignity. A lost fight costs one. At none, the run is over.">
        {Array.from({ length: DIGNITY }, (_, i) => (
          <i key={i} data-on={i < run.dignity || undefined}>
            ♥
          </i>
        ))}
      </span>
      <span className={styles.rungs} role="img" aria-label={`Rival ${run.rung + 1} of ${RIVALS.length}`}>
        {RIVALS.map((rival, i) => (
          <i key={rival.id} data-boss={rival.boss} data-at-rung={i === run.rung || undefined} data-done={i < run.rung || undefined} />
        ))}
      </span>
      <span className={styles.tools}>
        <button type="button" onClick={() => desk.turnTo('deck')}>
          DECK {run.deck.length}
        </button>
        <button type="button" aria-label="How it works" onClick={() => desk.turnTo('help')}>
          ?
        </button>
        <button type="button" aria-label={muted ? 'Sound on' : 'Sound off'} onClick={desk.toggleSound}>
          {muted ? '×' : '♪'}
        </button>
      </span>
    </header>
  )
}
