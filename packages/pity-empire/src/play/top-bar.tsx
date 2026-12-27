import type { Desk } from './desk'
import styles from './hud.module.css'
import { GoodIcon } from './icons'
import type { View } from './view'

/** What you own, what the time is, and how fast it is going. */
export function TopBar({ view, desk, loud }: { view: View; desk: Desk; loud: boolean }) {
  return (
    <header className={styles.top}>
      <ul className={styles.goods} aria-label="What you own">
        {view.goods.map(({ good, has, rate, room, full }) => (
          <li key={good} data-full={full || undefined} title={Number.isFinite(room) ? `${good}: room for ${room}` : good}>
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
        <button type="button" onClick={() => desk.pace({ paused: !view.paused })} aria-label={view.paused ? 'Go on' : 'Pause'} aria-pressed={view.paused}>
          {view.paused ? '▶' : 'II'}
        </button>
        <button type="button" onClick={() => desk.pace({ speed: view.speed >= 4 ? 1 : view.speed + 1 })} aria-label={`Speed ${view.speed}. Faster`}>
          {view.speed}×
        </button>
        <button type="button" className={styles.wideOnly} onClick={() => desk.toggleSound()} aria-label={loud ? 'Sound off' : 'Sound on'}>
          {loud ? '♪' : '♪̸'}
        </button>
        <button type="button" onClick={() => desk.set({ panel: view.ui.panel === 'menu' ? null : 'menu' })} aria-label="Menu">
          ☰
        </button>
      </div>
    </header>
  )
}
