import { t } from '../german'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { GoodIcon } from './icons'
import type { View } from './view'

/** What you own, what the time is, and how fast it is going. */
export function TopBar({ view, desk, loud }: { view: View; desk: Desk; loud: boolean }) {
  return (
    <header className={styles.top}>
      <ul className={styles.goods} aria-label={t('What you own')}>
        {view.goods.map(({ good, has, rate, room, full }) => (
          <li key={good} data-full={full || undefined} title={Number.isFinite(room) ? t('{good}: room for {n}', { good: t(good), n: room }) : t(good)}>
            <GoodIcon good={good} />
            <b>{has}</b>
            <small data-down={rate < 0 || undefined}>
              {rate >= 0 ? '+' : '−'}
              {Math.abs(rate)}
            </small>
          </li>
        ))}
      </ul>
      <div className={styles.time}>
        <span className={styles.clock}>{view.clock}</span>
        <button type="button" onClick={() => desk.pace({ paused: !view.paused })} aria-label={view.paused ? t('Go on') : t('Pause')} aria-pressed={view.paused}>
          {view.paused ? '▶' : 'II'}
        </button>
        <button type="button" onClick={() => desk.pace({ speed: view.speed >= 4 ? 1 : view.speed + 1 })} aria-label={t('Speed {n}. Faster', { n: view.speed })}>
          {view.speed}×
        </button>
        <button type="button" className={styles.wideOnly} onClick={() => desk.toggleSound()} aria-label={loud ? t('Sound off') : t('Sound on')}>
          {loud ? '♪' : '♪̸'}
        </button>
        <button type="button" onClick={() => desk.set({ panel: view.ui.panel === 'menu' ? null : 'menu' })} aria-label={t('Menu')}>
          ☰
        </button>
      </div>
    </header>
  )
}
