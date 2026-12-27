import { useState } from 'react'
import type { Desk, Hud } from './desk'
import styles from './hud.module.css'

const KEPT = { account: 'Saved with your account.', browser: 'Saved in this browser.' } as const

/** The corner button: sound, where the village is kept, and the keys for whoever has some. */
export function Menu({ hud, desk }: { hud: Hud; desk: Desk }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.menu}>
      <button type="button" className={styles.chip} aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div className={styles.sheet}>
          <button type="button" className={styles.toggle} aria-pressed={hud.sound} onClick={() => desk.setSound(!hud.sound)}>
            Sound {hud.sound ? 'on' : 'off'}
          </button>
          <p>{hud.kept ? KEPT[hud.kept] : 'Your village saves itself as you go.'}</p>
          <p>{hud.neighbours}</p>
          <dl className={styles.keys}>
            <dt>Walk</dt>
            <dd>W A S D or arrows</dd>
            <dt>Do</dt>
            <dd>E or space</dd>
            <dt>Pick up</dt>
            <dd>Q</dd>
            <dt>Sit, lie, dance</dt>
            <dd>Z, X, C</dd>
            <dt>Pockets</dt>
            <dd>1 to 0</dd>
          </dl>
        </div>
      )}
    </div>
  )
}
