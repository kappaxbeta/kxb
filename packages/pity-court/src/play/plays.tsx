import { FACES } from '../cases'
import { t } from '../german'
import styles from './plays.module.css'
import type { View } from './view'

/** What has been played in this case, said out loud: pity is not a secret. */
export function Plays({ view }: { view: View }) {
  if (view.plays.length === 0) return null
  return (
    <ul className={styles.plays} aria-live="polite">
      {view.plays.map(({ by, card, at }) => (
        <li key={by.id + card}>
          <b>{by.me ? t('YOU') : by.name}</b>: {t.any(FACES[card].played)}
          {at && (
            <>
              {' '}
              {t('to|whom an objection is made')} <b>{at.me ? t('YOU|against whom') : at.name}</b>
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
