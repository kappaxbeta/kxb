import { faceOf } from '@kxb/pity-deck/cards'
import { Card } from '@kxb/pity-deck/table'
import type { Desk } from '../desk'
import goods from '../goods.module.css'
import { Window } from '../window'
import type { Bout } from './bout'
import styles from './duel-result.module.css'

/** How it went, and the card that comes with it. Losing pays better, which is the whole idea. */
export function DuelResult({ desk, bout, result }: { desk: Desk; bout: Bout; result: NonNullable<Bout['result']> }) {
  const { won, bits, offer, feigned } = result
  return (
    <Window
      title={won ? 'you_won.exe' : 'there_there.exe'}
      className={`${goods.panel} ${styles.result}`}
      foot={
        <button type="button" className={goods.button} onClick={() => desk.duels.choose(null)}>
          NO CARD, THANKS
        </button>
      }
    >
      {bout.says && <p className={styles.says}>“{bout.says}”</p>}
      <p className={goods.say}>{won ? `You won ${bits} bits and an ordinary card. Pick one for your deck.` : feigned ? 'Real pity takes a real fight. These are the small ones. Pick one.' : `${bout.name} feels terrible about it, so these are better than what winners get. Pick one.`}</p>
      <div className={styles.offer}>
        {offer.map((id) => (
          <button key={id} type="button" onClick={() => desk.duels.choose(id)} aria-label={`Take ${faceOf(id).name}`}>
            <Card face={faceOf(id)} />
          </button>
        ))}
      </div>
    </Window>
  )
}
