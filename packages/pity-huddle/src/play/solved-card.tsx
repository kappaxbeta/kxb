import { t } from '../german'
import styles from './cards.module.css'
import type { Desk } from './desk'
import { howItWent } from './lines'
import { Pane } from './pane'
import type { View } from './view'

/** Low on the screen and small: what they want to see is the room. */
export function SolvedCard({ view, desk }: { view: View; desk: Desk }) {
  const { room, turns, asked } = view
  return (
    <div className={`${styles.over} ${styles.low}`}>
      <Pane title={t('PUZZLE {no}', { no: room.no })} label={t('Solved')} className={styles.card}>
        <h3>{t('NOBODY IS ALONE')}</h3>
        <p>{howItWent(turns, room.par, asked)}</p>
        <div className={styles.row}>
          <button type="button" className={styles.main} autoFocus onClick={desk.enter}>
            {t('PUZZLE {no}', { no: room.no + 1 })}
          </button>
        </div>
      </Pane>
    </div>
  )
}
