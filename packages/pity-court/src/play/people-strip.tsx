import { Face, type Mood } from '../art/face'
import { t } from '../german'
import styles from './people-strip.module.css'
import type { Someone, View } from './view'

/** Everybody playing this case, and who the room is still waiting for. */
export function PeopleStrip({ view, doing, waiting }: { view: View; doing: string; waiting: string }) {
  const seated = view.people.filter((one) => one.seated && one.here)
  const due = (view.late ?? seated).filter((one) => !one.done && one.here)
  return (
    <div className={styles.strip}>
      <ul aria-label={t('Who is done')}>
        {seated.map((one) => (
          <li key={one.id} data-done={one.done || undefined}>
            <Face seat={one.seat} mood={moodOf(one)} size={34} />
            <span>{one.me ? t('YOU') : one.name}</span>
          </li>
        ))}
      </ul>
      <p aria-live="polite">{due.length === 0 ? doing : due.length === 1 ? due[0].me ? t('Waiting for you') : t('Waiting for {name}', { name: due[0].name }) : `${due.length} ${waiting}`}</p>
    </div>
  )
}

const moodOf = (one: Someone): Mood => (one.done ? 'done' : 'calm')
