import { useState } from 'react'
import { LAST_ROOM } from '../rules'
import styles from './cover.module.css'
import type { Desk } from './desk'
import { GhostFace } from './ghost-face'
import { company, roomName, wentOut } from './lines'
import { Kana, Spine, Sticker, Title } from './sleeve'
import type { View } from './view'

/** The cover, over everybody you have been so far. One button, unless there is a run to go on with. */
export function Cover({ view, desk }: { view: View; desk: Desk }) {
  const { shelf, saved } = view
  const [sure, setSure] = useState(false)
  const { souls, no, best, outs, fewest } = shelf
  return (
    <div className={`${styles.cover} font-pixel`} data-cover>
      <Spine />
      <div className={styles.body}>
        <header className={styles.head}>
          <span>KXB ARCADE</span>
          <span className={styles.who}>1 PLAYER + {souls.length || 'NO'} GHOST{souls.length === 1 ? '' : 'S'}</span>
        </header>
        <div className={styles.rule} />
        <Title />
        <Kana />
        <Sticker />

        <section className={styles.souls} aria-label="Your ghosts">
          <h2>TRY NO. {no}</h2>
          {souls.length > 0 && (
            <ul>
              {souls.map((soul) => (
                <li key={soul.no}>
                  <GhostFace habit={soul.habit} className={styles.ghost} />
                </li>
              ))}
            </ul>
          )}
          <p>{company(souls.length)}</p>
          {(best >= 0 || outs > 0) && (
            <p className={styles.best}>
              Furthest: {outs > 0 ? wentOut(outs, fewest) : `${roomName(best).toLowerCase()} of ${LAST_ROOM + 1}`}
            </p>
          )}
        </section>

        <footer className={styles.foot}>
          <div className={styles.row}>
            <button type="button" className={styles.start} onClick={saved ? desk.resume : desk.start}>
              {saved ? 'GO ON' : 'GO IN'}
            </button>
            {souls.length > 0 && (
              <button
                type="button"
                className={styles.choice}
                onBlur={() => setSure(false)}
                onClick={() => {
                  if (sure) desk.forget()
                  setSure(!sure)
                }}
              >
                {sure ? 'SURE? THEY WILL WAVE' : 'LET THEM GO'}
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  )
}
