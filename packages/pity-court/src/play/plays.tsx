import { FACES } from '../cases'
import styles from './plays.module.css'
import type { View } from './view'

/** What has been played in this case, said out loud: pity is not a secret. */
export function Plays({ view }: { view: View }) {
  if (view.plays.length === 0) return null
  return (
    <ul className={styles.plays} aria-live="polite">
      {view.plays.map(({ by, card, at }) => (
        <li key={by.id + card}>
          <b>{by.me ? 'YOU' : by.name}</b>: {FACES[card].played}
          {at && (
            <>
              {' '}
              to <b>{at.me ? 'YOU' : at.name}</b>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
