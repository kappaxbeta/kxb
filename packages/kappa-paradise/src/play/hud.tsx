import type { Desk, Hud as HudState } from './desk'
import { Shell } from './item-icon'
import { Menu } from './menu'
import { Pockets } from './pockets'
import { Shop } from './shop'
import styles from './hud.module.css'

/**
 * Everything on top of the village while it is being lived in.
 *
 * It decides nothing: every word on it comes from the desk, and every button
 * on it calls the desk. The big button says what it will do before it does it,
 * because that sentence is the whole of the instructions.
 */
export function Hud({ hud, desk }: { hud: HudState; desk: Desk }) {
  return (
    <div className={styles.hud} data-night={hud.night || undefined} data-place={hud.place} data-pose={hud.pose}>
      {/* Remade at every door, so the blink plays again. Its key and the toast's are siblings, hence the words in them. */}
      {hud.doors > 0 && <div key={`door-${hud.doors}`} className={styles.curtain} />}

      <div className={styles.top}>
        <div className={styles.chips}>
          <span className={styles.chip}>
            <i className={styles.sky} />
            Day {hud.day} · {hud.clock}
          </span>
          <span className={styles.chip}>
            <Shell className={styles.shell} />
            {hud.shells}
          </span>
        </div>
        <Menu hud={hud} desk={desk} />
      </div>

      {hud.toast && (
        <p key={`toast-${hud.toast.id}`} className={styles.toast} role="status">
          {hud.toast.text}
        </p>
      )}

      <div className={styles.bottom}>
        {hud.talk && (
          <button type="button" className={styles.talk} data-talk onClick={desk.act}>
            <b>{hud.talk.name}</b>
            <span aria-live="polite">{hud.talk.text}</span>
          </button>
        )}
        <div className={styles.buttons}>
          <button type="button" className={styles.pose} aria-pressed={hud.pose === 'sit'} onClick={() => desk.pose('sit')}>
            Sit<kbd>Z</kbd>
          </button>
          <button type="button" className={styles.pose} aria-pressed={hud.pose === 'lie'} onClick={() => desk.pose('lie')}>
            Lie<kbd>X</kbd>
          </button>
          <button type="button" className={styles.pose} aria-pressed={hud.pose === 'dance'} onClick={() => desk.pose('dance')}>
            Dance<kbd>C</kbd>
          </button>
          {hud.other && (
            <button type="button" className={styles.other} onClick={desk.other}>
              {hud.other}
              <kbd>Q</kbd>
            </button>
          )}
          <button type="button" className={styles.main} disabled={!hud.main} onClick={desk.act}>
            {hud.main ?? '·'}
            {hud.main && <kbd>E</kbd>}
          </button>
        </div>
        <Pockets hud={hud} desk={desk} />
      </div>

      <Shop hud={hud} desk={desk} />
    </div>
  )
}
