import { t } from '../german'
import type { Clerk } from './clerk'
import styles from './hand.module.css'
import { SympathyCard } from './sympathy-card'
import type { View } from './view'

/** The sympathy you have been shown so far. Nothing at all is drawn for somebody who has none yet. */
export function Hand({ view, clerk }: { view: View; clerk: Clerk }) {
  // While writing you may want to see what you are keeping for the vote; at the vote there is nothing left to plan.
  const cards = view.phase === 'voting' ? view.hand.filter((one) => one.open) : view.hand
  if (cards.length === 0) return null
  return (
    <section className={styles.hand} aria-label={t('Your sympathy cards')}>
      <h3>{t('YOUR SYMPATHY CARDS')}</h3>
      <div>
        {cards.map(({ card, open }) => (
          <SympathyCard key={card} card={card} open={open} onPlay={() => clerk.play(card)} />
        ))}
      </div>
    </section>
  )
}
