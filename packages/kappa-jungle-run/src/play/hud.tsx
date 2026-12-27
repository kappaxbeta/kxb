'use client'

import { CHARGES } from '../run'
import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'

/** What lies over the run: how far, the aura, and now and then a word. */
export function Hud({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { far, best, record, charges, filling, found, region, shout, learning, muted, paused, dragon } = desktop
  return (
    <div className={styles.hud} style={{ '--aura': dragon.aura } as React.CSSProperties}>
      <div className={styles.top}>
        <div className={styles.way}>
          <span className={styles.far} data-record={record || undefined}>
            {far}
            <small> m</small>
          </span>
          <span className={styles.small}>{record ? 'new best!' : best > 0 ? `best ${best} m` : region}</span>
        </div>
        <div className={styles.aura} role="img" aria-label={`${charges} of ${CHARGES} aura charges, ${found} balls`}>
          <span className={styles.balls}>
            {Array.from({ length: CHARGES }, (_, n) => (
              <i key={n} className={styles.ball} data-full={n < charges || undefined} style={{ '--full': n < charges ? 1 : n === charges ? filling : 0 } as React.CSSProperties} />
            ))}
          </span>
          <span className={styles.small}>{found} balls</span>
        </div>
        <div className={styles.keys}>
          <button type="button" className={styles.key} aria-label={muted ? 'Sound on' : 'Sound off'} onClick={(event) => (event.currentTarget.blur(), desk.mute())}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
              {muted ? <path d="M16 9l6 6m0-6l-6 6" /> : <path d="M16.5 8.5c2 2 2 5 0 7M19 6c3.4 3.4 3.4 8.6 0 12" />}
            </svg>
          </button>
          <button type="button" className={styles.key} aria-label="Pause" onClick={(event) => (event.currentTarget.blur(), desk.pause())}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14M16 5v14" strokeWidth="4" />
            </svg>
          </button>
        </div>
      </div>

      {shout && (
        <div key={shout.id} className={styles.shout} role="status" onAnimationEnd={(event) => event.target === event.currentTarget && desk.hush(shout.id)}>
          <span className={styles.big}>{shout.big}</span>
          {shout.small && <span className={styles.under}>{shout.small}</span>}
        </div>
      )}

      {learning && (
        <ul className={styles.how}>
          <li className={styles.byKey}>
            <kbd>◀</kbd> <kbd>▶</kbd> steer
          </li>
          <li className={styles.byKey}>
            <kbd>SPACE</kbd> jump, again to flap, hold to glide
          </li>
          <li className={styles.byKey}>
            <kbd>▼</kbd> slide
          </li>
          <li className={styles.byThumb}>Drag to steer</li>
          <li className={styles.byThumb}>Flick up to jump, again to flap, keep holding to glide</li>
          <li className={styles.byThumb}>Flick down to slide</li>
        </ul>
      )}

      {paused && (
        <div className={styles.pause}>
          <h2>PAUSED</h2>
          <button type="button" className={styles.main} autoFocus onClick={() => desk.goOn()}>
            KEEP RUNNING
          </button>
          <button type="button" className={styles.other} onClick={() => desk.home()}>
            Change Kappa
          </button>
        </div>
      )}
    </div>
  )
}
