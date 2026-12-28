import { RIVALS } from '../rivals'
import { DIGNITY } from '../rules'
import type { Desk } from './desk'
import styles from './table.module.css'
import type { View } from './view'
import { t } from '../german'

/** Dignity, how far up you are, and the three small buttons. */
export function TopBar({ view, desk }: { view: View; desk: Desk }) {
  const { run, muted } = view
  return (
    <header className={styles.top}>
      <span className={styles.dignity} role="img" aria-label={t('Dignity: {n} of {all}', { n: run.dignity, all: DIGNITY })} title={t('Dignity. A lost fight costs one. At none, the run is over.')}>
        {Array.from({ length: DIGNITY }, (_, i) => (
          <i key={i} data-on={i < run.dignity || undefined}>
            ♥
          </i>
        ))}
      </span>
      <span className={styles.rungs} role="img" aria-label={t('Rival {n} of {all}', { n: run.rung + 1, all: RIVALS.length })}>
        {RIVALS.map((rival, i) => (
          <i key={rival.id} data-boss={rival.boss} data-at-rung={i === run.rung || undefined} data-done={i < run.rung || undefined} />
        ))}
      </span>
      <span className={styles.tools}>
        <button type="button" onClick={() => desk.turnTo('deck')}>
          {t('DECK {n}', { n: run.deck.length })}
        </button>
        <button type="button" aria-label={t('How it works')} onClick={() => desk.turnTo('help')}>
          ?
        </button>
        <button type="button" aria-label={muted ? t('Sound on') : t('Sound off')} onClick={desk.toggleSound}>
          {muted ? '×' : '♪'}
        </button>
      </span>
    </header>
  )
}
