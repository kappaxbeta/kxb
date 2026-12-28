import { Gavel } from '../art/gavel'
import { Judge } from '../art/judge'
import { t } from '../german'
import styles from './charge-screen.module.css'
import type { View } from './view'

/** The charge, read out. Nothing to press: it is the one moment everybody looks up. */
export function ChargeScreen({ view }: { view: View }) {
  const { accused, me } = view
  return (
    <main className={styles.charge} data-page="charge">
      <div className={styles.bench}>
        <Judge className={styles.judge} />
        <Gavel className={styles.gavel} />
      </div>
      <div className={styles.words} role="status">
        <p className={styles.against}>{t('THE COURT AGAINST')}</p>
        <h2 className={styles.name}>{accused?.me ? t('YOU|against whom') : (accused?.name ?? t('SOMEBODY'))}</h2>
        <p className={styles.crime}>{t('Charged with {crime}.', { crime: view.crime })}</p>
        <p className={styles.evidence}>{t('Evidence: {evidence}', { evidence: view.evidence })}</p>
        {me && !me.seated && <p className={styles.evidence}>{t('You play from the next case.')}</p>}
      </div>
    </main>
  )
}
