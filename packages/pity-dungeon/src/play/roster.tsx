import { HABIT_FACTS, type Run } from '../rules'
import { GhostFace } from './ghost-face'
import styles from './hud.module.css'

/** Your ghosts, in the order they went. Lit is ready; a number is how many turns they need yet. */
export function Roster({ run }: { run: Run }) {
  if (run.ghosts.length === 0) return <p className={styles.nobody}>{run.no === 1 ? 'No ghosts yet' : 'Nobody with you'}</p>
  return (
    <ul className={styles.roster} aria-label="Your ghosts">
      {run.ghosts.map(({ no, habit, rest }) => {
        const { name, does } = HABIT_FACTS[habit]
        const left = Math.max(0, rest)
        return (
          <li key={no} data-ready={rest === 0 || undefined} title={`No. ${no}, ${name}. ${does}`} aria-label={`No. ${no}, ${name}, ${left === 0 ? 'ready' : `ready in ${left} turns`}`}>
            <GhostFace habit={habit} className={styles.ghost} />
            {left > 0 && <span className={styles.rest}>{left}</span>}
          </li>
        )
      })}
    </ul>
  )
}
