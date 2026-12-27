import { WORDS } from '../cards/describe'
import type { Desk } from './desk'
import styles from './screens.module.css'
import { Sheet } from './sheet'

const PITY = [
  { word: 'You get hit', means: 'Every 12 damage, the crowd throws you a free card.' },
  { word: 'You lose a fight', means: 'It costs a heart, and the rival gives you a card better than any prize. The less you hurt them, the better it is. The more you hurt them, the weaker they start the rematch.' },
  { word: 'You lose the run', means: 'You keep one card for the next run.' },
] as const

export function HelpPanel({ desk }: { desk: Desk }) {
  return (
    <Sheet title="LOSE BETTER" tone="plain">
      <p className={styles.fact}>Beat nine rivals with five hearts. You will not manage it with the cards you win.</p>
      <dl className={styles.words}>
        {PITY.map(({ word, means }) => (
          <div key={word} data-pity>
            <dt>{word}</dt>
            <dd>{means}</dd>
          </div>
        ))}
        {WORDS.map(({ word, means }) => (
          <div key={word}>
            <dt>{word}</dt>
            <dd>{means}</dd>
          </div>
        ))}
        <div>
          <dt>Keys</dt>
          <dd>1 to 9 play a card, E ends the turn, D opens the deck.</dd>
        </div>
      </dl>
      <div className={styles.row}>
        <button type="button" className={styles.go} onClick={() => desk.turnTo(null)}>
          BACK
        </button>
        <button type="button" className={styles.quiet} onClick={desk.toCover}>
          Leave the table
        </button>
      </div>
    </Sheet>
  )
}
