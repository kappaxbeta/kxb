import { Figure } from '../art/figure'
import { rivalOf } from '../rules'
import type { Desk } from './desk'
import { Offer } from './offer'
import styles from './screens.module.css'
import { Sheet } from './sheet'
import type { View } from './view'

const TITLES = ['SO CLOSE. HAVE A CARD.', 'YOU LOST! LUCKY YOU.', 'OH NO. OH, SWEETHEART.'] as const

/** The best screen in the game. */
export function LostScreen({ view, desk }: { view: View; desk: Desk }) {
  const { run } = view
  if (run.stage.at !== 'lost') return null
  const rival = rivalOf(run)
  const { sorry, offer } = run.stage
  return (
    <Sheet title={TITLES[sorry]} tone="lost">
      <div className={styles.sorry}>
        <Figure id={rival.id} mood="sorry" className={styles.sorryFace} />
        <p className={styles.quote}>
          “{rival.talk.sorry[sorry]}”<cite>{rival.name}</cite>
        </p>
      </div>
      <Offer ids={offer} onTake={(id) => desk.do({ do: 'take', id })} />
      <p className={styles.fact}>
        {run.left < rival.health
          ? `Half the damage you did stays. The rematch starts at ${run.left} of ${rival.health}.`
          : 'Not a scratch on them, so the rematch starts at full health. The card is better, though.'}{' '}
        <span className={styles.hearts}>
          {run.dignity} {run.dignity === 1 ? 'heart' : 'hearts'} of dignity left.
        </span>
      </p>
      <button type="button" className={styles.quiet} onClick={() => desk.do({ do: 'skip' })}>
        No thanks, I have my pride
      </button>
    </Sheet>
  )
}
