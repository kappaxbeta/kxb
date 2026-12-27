import { rivalOf } from '../rules'
import type { Desk } from './desk'
import { Offer } from './offer'
import styles from './screens.module.css'
import { Sheet } from './sheet'
import type { View } from './view'

/** Winning. It is fine. */
export function WonScreen({ view, desk }: { view: View; desk: Desk }) {
  const { run } = view
  if (run.stage.at !== 'won') return null
  return (
    <Sheet title="YOU WON. OH WELL." tone="won">
      <p className={styles.quote}>
        “{rivalOf(run).talk.beaten}”<cite>{rivalOf(run).name}</cite>
      </p>
      <Offer ids={run.stage.offer} onTake={(id) => desk.do({ do: 'take', id })} />
      <p className={styles.fact}>Nobody feels sorry for a winner, so these are ordinary. You can also make the deck better by making it smaller.</p>
      <div className={styles.row}>
        <button type="button" className={styles.choice} onClick={() => desk.turnTo('tidy')}>
          Throw a card away instead
        </button>
        <button type="button" className={styles.quiet} onClick={() => desk.do({ do: 'skip' })}>
          Take nothing
        </button>
      </div>
    </Sheet>
  )
}
