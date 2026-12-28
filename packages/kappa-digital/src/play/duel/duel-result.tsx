import { faceOf, nameOf } from '@kxb/pity-deck/cards'
import { Card } from '@kxb/pity-deck/table'
import { t } from '../../german'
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
      title={won ? t('you_won.exe') : t('there_there.exe')}
      className={`${goods.panel} ${styles.result}`}
      foot={
        <button type="button" className={goods.button} onClick={() => desk.duels.choose(null)}>
          {t('NO CARD, THANKS')}
        </button>
      }
    >
      {bout.says && <p className={styles.says}>{t('“{words}”', { words: bout.says })}</p>}
      <p className={goods.say}>{won ? t('You won {n} bits and an ordinary card. Pick one for your deck.', { n: bits }) : feigned ? t('Real pity takes a real fight. These are the small ones. Pick one.') : t('{name} feels terrible about it, so these are better than what winners get. Pick one.', { name: bout.name })}</p>
      <div className={styles.offer}>
        {offer.map((id) => (
          <button key={id} type="button" onClick={() => desk.duels.choose(id)} aria-label={t('Take {card}', { card: nameOf(id) })}>
            <Card face={faceOf(id)} />
          </button>
        ))}
      </div>
    </Window>
  )
}
