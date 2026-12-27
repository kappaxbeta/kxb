import styles from './cards.module.css'
import type { Desk } from './desk'
import { GhostFace } from './ghost-face'
import { Pane } from './pane'
import type { View } from './view'

/** Out, all of you. The ghosts go too: they were only ever waiting for one of you to manage it. */
export function OutCard({ view, desk }: { view: View; desk: Desk }) {
  const { run, shelf } = view
  const { ghosts, no } = run
  return (
    <div className={styles.over}>
      <Pane title="EXIT.EXE" label="You got out" className={styles.card}>
        <h3>YOU ALL GOT OUT</h3>
        <p>
          {no === 1 ? 'On the first try. Nobody had to die, which is a little lonely.' : `It took ${no} tries. The Manager is holding the door.`}
        </p>
        {ghosts.length > 0 && (
          <>
            <div className={styles.parade}>
              {ghosts.map((ghost) => (
                <GhostFace key={ghost.no} habit={ghost.habit} className={styles.small2} />
              ))}
            </div>
            <p className={styles.small}>{ghosts.length === 1 ? 'Your ghost is' : 'Your ghosts are'} free to go. They hang about for a bit anyway.</p>
          </>
        )}
        <p className={styles.small}>
          Out {shelf.outs === 1 ? 'once' : `${shelf.outs} times`} so far. Fewest tries: {shelf.fewest}.
        </p>
        <div className={styles.row}>
          <button type="button" className={styles.main} autoFocus onClick={desk.start}>
            FROM THE TOP
          </button>
          <button type="button" onClick={desk.toCover}>
            COVER
          </button>
        </div>
      </Pane>
    </div>
  )
}
