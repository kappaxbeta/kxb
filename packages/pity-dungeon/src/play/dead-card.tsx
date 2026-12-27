import { HABIT_FACTS } from '../rules'
import styles from './cards.module.css'
import type { Desk } from './desk'
import { GhostFace } from './ghost-face'
import { company, howItEnded, roomName, sorry } from './lines'
import { Pane } from './pane'
import type { View } from './view'

/** The end of you, and the first look at what it left behind. This is the good part. */
export function DeadCard({ view, desk }: { view: View; desk: Desk }) {
  const { run, shelf, movedOn } = view
  if (run.stage.at !== 'dead') return null
  const { by, soul } = run.stage
  const { name, does } = HABIT_FACTS[soul.habit]
  return (
    <div className={styles.over}>
      <Pane title={`TRY NO. ${run.no} HAS STOPPED RESPONDING`} label="You are out" className={styles.card}>
        <h3>{howItEnded(by)}</h3>
        <p>
          {sorry(by)} You got to {roomName(run.room).toLowerCase()}.
        </p>
        <div className={styles.meet}>
          <GhostFace habit={soul.habit} className={styles.portrait} />
          <p>
            <small>It leaves ghost no. {soul.no}</small>
            <b>{name.toUpperCase()}</b>
            <span>{does}</span>
          </p>
        </div>
        <p className={styles.small}>
          {company(shelf.souls.length)}
          {movedOn !== null && ` No. ${movedOn} has moved on, and says thanks.`}
        </p>
        <div className={styles.row}>
          <button type="button" className={styles.main} autoFocus onClick={desk.start}>
            GO AGAIN
          </button>
          <button type="button" onClick={desk.toCover}>
            COVER
          </button>
        </div>
      </Pane>
    </div>
  )
}
