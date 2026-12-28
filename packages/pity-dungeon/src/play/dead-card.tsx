import { HABIT_FACTS } from '../rules'
import styles from './cards.module.css'
import type { Desk } from './desk'
import { GhostFace } from './ghost-face'
import { company, howItEnded, sorry } from './lines'
import { Pane } from './pane'
import type { View } from './view'
import { t } from '../german'

/** The end of you, and the first look at what it left behind. This is the good part. */
export function DeadCard({ view, desk }: { view: View; desk: Desk }) {
  const { run, shelf, movedOn } = view
  if (run.stage.at !== 'dead') return null
  const { by, soul } = run.stage
  const { name, does } = HABIT_FACTS[soul.habit]
  return (
    <div className={styles.over}>
      <Pane title={t('TRY NO. {n} HAS STOPPED RESPONDING', { n: run.no })} label={t('You are out')} className={styles.card}>
        <h3>{howItEnded(by)}</h3>
        <p>
          {sorry(by)} {t('You got to room {n}.', { n: run.room + 1 })}
        </p>
        <div className={styles.meet}>
          <GhostFace habit={soul.habit} className={styles.portrait} />
          <p>
            <small>{t('It leaves ghost no. {n}', { n: soul.no })}</small>
            <b>{t.any(name).toUpperCase()}</b>
            <span>{t.any(does)}</span>
          </p>
        </div>
        <p className={styles.small}>
          {company(shelf.souls.length)}
          {movedOn !== null && ` ${t('No. {n} has moved on, and says thanks.', { n: movedOn })}`}
        </p>
        <div className={styles.row}>
          <button type="button" className={styles.main} autoFocus onClick={desk.start}>
            {t('GO AGAIN')}
          </button>
          <button type="button" onClick={desk.toCover}>
            {t('COVER')}
          </button>
        </div>
      </Pane>
    </div>
  )
}
