import styles from './card.module.css'
import { t } from '../german'

export function Pause({ stopped, onBack, onLeave }: { stopped: boolean; onBack: () => void; onLeave: () => void }) {
  return (
    <div className={`${styles.shade} font-pixel`}>
      <section className={styles.card} aria-label={t('Paused')}>
        <h2 className={styles.head}>{stopped ? t('PAUSED') : t('STILL GOING')}</h2>
        <p className={styles.line}>{t(stopped ? 'The sun can wait. It has not moved since 1986.' : 'Other people are racing, so this does not stop. Leave, and a bot takes your wheel.')}</p>
        <div className={styles.row}>
          <button type="button" className={styles.main} onClick={onBack} autoFocus>
            {t('BACK TO IT')}
          </button>
          <button type="button" onClick={onLeave}>
            {t('LEAVE THE RACE')}
          </button>
        </div>
      </section>
    </div>
  )
}
