import { HABIT_FACTS, type Run } from '../rules'
import { GhostFace } from './ghost-face'
import styles from './hud.module.css'
import { t } from '../german'

/** Your ghosts, in the order they went. Lit is ready; a number is how many turns they need yet. */
export function Roster({ run }: { run: Run }) {
  if (run.ghosts.length === 0) return <p className={styles.nobody}>{run.no === 1 ? t('No ghosts yet') : t('Nobody with you')}</p>
  return (
    <ul className={styles.roster} aria-label={t('Your ghosts')}>
      {run.ghosts.map(({ no, habit, rest }) => {
        const slots = { no, name: t.any(HABIT_FACTS[habit].name), n: Math.max(0, rest) }
        const { n: left } = slots
        const when = left === 0 ? t('No. {no}, {name}, ready', slots) : left === 1 ? t('No. {no}, {name}, ready in 1 turns', slots) : t('No. {no}, {name}, ready in {n} turns', slots)
        return (
          <li key={no} data-ready={rest === 0 || undefined} title={t('No. {no}, {name}. {does}', { ...slots, does: t.any(HABIT_FACTS[habit].does) })} aria-label={when}>
            <GhostFace habit={habit} className={styles.ghost} />
            {left > 0 && <span className={styles.rest}>{left}</span>}
          </li>
        )
      })}
    </ul>
  )
}
