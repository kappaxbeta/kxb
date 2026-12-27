import styles from './screen.module.css'
import type { View } from './view'

/** The charge, in one sentence, for every page after the one that shouts it. */
export function CaseLine({ view, evidence }: { view: View; evidence?: boolean }) {
  const { accused } = view
  return (
    <p className={styles.case}>
      <b>{accused?.me ? 'You' : (accused?.name ?? 'Somebody')}</b> {accused?.me ? 'are' : 'is'} charged with {view.crime}.{evidence && <small>Evidence: {view.evidence}</small>}
    </p>
  )
}
