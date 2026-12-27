import { THINGS, type Run, type Thing } from '../rules'
import type { Desk } from './desk'
import styles from './cards.module.css'
import { Pane } from './pane'
import { ThingIcon } from './thing-icon'

/** The room is yours, and there are two things in it. */
export function OfferCard({ things, run, desk }: { things: Thing[]; run: Run; desk: Desk }) {
  return (
    <div className={styles.over}>
      <Pane title="ROOM CLEARED" label="Take one thing along" className={styles.card}>
        <h3>Take one along</h3>
        <div className={styles.offer}>
          {things.map((thing, index) => (
            <button key={thing} type="button" className={styles.thing} onClick={() => desk.take(thing)}>
              <ThingIcon thing={thing} className={styles.icon} />
              <span>
                <b>{THINGS[thing].name}</b>
                <span>{THINGS[thing].does}</span>
              </span>
              <kbd>{index + 1}</kbd>
            </button>
          ))}
        </div>
        <p className={styles.small}>
          You have {run.you.hp} of {run.you.max} hearts.
        </p>
      </Pane>
    </div>
  )
}
