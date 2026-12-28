import { faceOf, nameOf, type Kind } from '../cards'
import { Card } from './card'
import type { Desk } from './desk'
import styles from './screens.module.css'
import { Sheet } from './sheet'
import type { View } from './view'
import { t } from '../german'

const ORDER: readonly Kind[] = ['heartbroken', 'so-sorry', 'sorry', 'plain', 'starter', 'crowd', 'junk']

/** Every card you own, best first; and the same list as somewhere to throw one out. */
export function DeckPanel({ view, desk, tidy }: { view: View; desk: Desk; tidy: boolean }) {
  const deck = [...view.run.deck].sort((a, b) => {
    const rank = (id: string) => ORDER.indexOf(faceOf(id).kind)
    return rank(a.id) - rank(b.id) || a.id.localeCompare(b.id)
  })
  return (
    <Sheet title={tidy ? t('THROW ONE AWAY') : t('YOUR DECK: {n}', { n: deck.length })} tone="plain">
      <div className={styles.deck}>
        {deck.map((card) =>
          tidy ? (
            <button key={card.uid} type="button" className={styles.pick} aria-label={t('Throw away {card}', { card: nameOf(card.id) })} onClick={() => desk.do({ do: 'tidy', uid: card.uid })}>
              <Card face={faceOf(card.id)} />
            </button>
          ) : (
            <Card key={card.uid} face={faceOf(card.id)} />
          ),
        )}
      </div>
      <button type="button" className={styles.go} onClick={() => desk.turnTo(null)}>
        {t('BACK')}
      </button>
    </Sheet>
  )
}
