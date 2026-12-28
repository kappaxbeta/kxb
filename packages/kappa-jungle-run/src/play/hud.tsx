'use client'

import { CHARGES } from '../run'
import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'
import { balls, t } from '../german'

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
          <span className={styles.small}>{record ? t('new best!') : best > 0 ? t('best {n} m', { n: best }) : t.any(region)}</span>
        </div>
        <div className={styles.aura} role="img" aria-label={t('{n} of {all} aura charges, {balls} balls', { n: charges, all: CHARGES, balls: found })}>
          <span className={styles.balls}>
            {Array.from({ length: CHARGES }, (_, n) => (
              <i key={n} className={styles.ball} data-full={n < charges || undefined} style={{ '--full': n < charges ? 1 : n === charges ? filling : 0 } as React.CSSProperties} />
            ))}
          </span>
          <span className={styles.small}>{balls(found)}</span>
        </div>
        <div className={styles.keys}>
          <button type="button" className={styles.key} aria-label={muted ? t('Sound on') : t('Sound off')} onClick={(event) => (event.currentTarget.blur(), desk.mute())}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
              {muted ? <path d="M16 9l6 6m0-6l-6 6" /> : <path d="M16.5 8.5c2 2 2 5 0 7M19 6c3.4 3.4 3.4 8.6 0 12" />}
            </svg>
          </button>
          <button type="button" className={styles.key} aria-label={t('Pause')} onClick={(event) => (event.currentTarget.blur(), desk.pause())}>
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
            <kbd>◀</kbd> <kbd>▶</kbd> {t('steer')}
          </li>
          <li className={styles.byKey}>
            <kbd>{t('SPACE')}</kbd> {t('jump, again to flap, hold to glide')}
          </li>
          <li className={styles.byKey}>
            <kbd>▼</kbd> {t('slide')}
          </li>
          <li className={styles.byThumb}>{t('Drag to steer')}</li>
          <li className={styles.byThumb}>{t('Flick up to jump, again to flap, keep holding to glide')}</li>
          <li className={styles.byThumb}>{t('Flick down to slide')}</li>
        </ul>
      )}

      {paused && (
        <div className={styles.pause}>
          <h2>{t('PAUSED')}</h2>
          <button type="button" className={styles.main} autoFocus onClick={() => desk.goOn()}>
            {t('KEEP RUNNING')}
          </button>
          <button type="button" className={styles.other} onClick={() => desk.home()}>
            {t('Change Kappa')}
          </button>
        </div>
      )}
    </div>
  )
}
