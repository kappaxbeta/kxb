import { t } from '../german'
import { Around } from './around'
import styles from './screen.module.css'
import type { View } from './view'

/** The charge, in one sentence, for every page after the one that shouts it. */
export function CaseLine({ view, evidence }: { view: View; evidence?: boolean }) {
  const { accused } = view
  return (
    <p className={styles.case}>
      <Around sentence={accused?.me ? t('{who} are charged with {crime}.', { crime: view.crime }) : t('{who} is charged with {crime}.', { crime: view.crime })}>{accused?.me ? t('You') : (accused?.name ?? t('Somebody'))}</Around>
      {evidence && <small>{t('Evidence: {evidence}', { evidence: view.evidence })}</small>}
    </p>
  )
}
