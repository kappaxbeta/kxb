import styles from './cards.module.css'
import type { Desk } from './desk'
import { Pane } from './pane'
import type { View } from './view'

/** The menu, and the page that says how it works. */
export function MenuPane({ view, desk }: { view: View; desk: Desk }) {
  if (view.panel === 'help') {
    return (
      <div className={styles.over}>
        <Pane title="HOW.TXT" label="How it works" className={`${styles.card} ${styles.wide}`} onClose={() => desk.turnTo(null)}>
          <p>Swipe, or use the arrow keys. The room tilts, and everybody slides until something stops them.</p>
          <p>Whoever comes to rest next to somebody holds on, and from then on they slide as one. When all of them are one huddle, nobody is alone and the room is done.</p>
          <p>Every room has a way, and somebody has checked. PITY shows you the next tilt, or how many to take back.</p>
          <p className={styles.small}>They never run out, and number twelve is the same for everybody. Keys: Z takes one back, R starts over, H is pity.</p>
        </Pane>
      </div>
    )
  }
  return (
    <div className={styles.over}>
      <Pane title="MENU" className={`${styles.card} ${styles.narrow}`} onClose={() => desk.turnTo(null)}>
        <div className={styles.column}>
          <button type="button" className={styles.main} autoFocus onClick={() => desk.turnTo(null)}>
            GO ON
          </button>
          <button type="button" onClick={() => desk.turnTo('help')}>
            HOW IT WORKS
          </button>
          <button type="button" onClick={desk.mute}>
            SOUND: {view.muted ? 'OFF' : 'ON'}
          </button>
          {!view.solved && (
            <button type="button" onClick={desk.leaveThem}>
              LEAVE THEM, NEXT ONE
            </button>
          )}
          <button type="button" onClick={desk.toCover}>
            COVER
          </button>
        </div>
      </Pane>
    </div>
  )
}
