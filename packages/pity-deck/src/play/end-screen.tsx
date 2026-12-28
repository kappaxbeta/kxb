import { Figure } from '../art/figure'
import { numeral } from '@kxb/tongue'
import { nameOf } from '../cards'
import { rivalOf, scoreOf, verdict } from '../rules'
import type { Desk } from './desk'
import { Offer } from './offer'
import styles from './screens.module.css'
import { KEEPSAKES } from './shelf'
import { Sheet } from './sheet'
import type { View } from './view'
import { t } from '../german'

/** The end of a run, either way. Losing a whole one is pity's biggest size: a card for next time. */
export function EndScreen({ view, desk }: { view: View; desk: Desk }) {
  const { run, shelf } = view
  const { stage } = run
  if (stage.at !== 'over' && stage.at !== 'champion') return null
  const score = scoreOf(run)
  const rival = rivalOf(run)
  const champion = stage.at === 'champion'
  return (
    <Sheet title={champion ? t('YOU BEAT THE SUN') : t('OUT OF DIGNITY')} tone={champion ? 'won' : 'lost'}>
      <div className={styles.sorry}>
        <Figure id={rival.id} mood={champion ? 'calm' : 'sorry'} className={styles.sorryFace} />
        <p className={styles.quote}>
          {t('“{words}”', { words: t.any(champion ? rival.talk.beaten : rival.talk.sorry[2]) })}
          <cite>{t.any(rival.name)}</cite>
        </p>
      </div>
      <p className={styles.score}>{numeral(score)}</p>
      <p className={styles.fact}>
        {verdict(run)} <span className={styles.hearts}>{t('Best: {n}', { n: numeral(Math.max(shelf.best, score)) })}</span>
      </p>
      {stage.at === 'over' && stage.offer.length > 0 && (
        <>
          <h3 className={styles.sub}>{stage.kept ? t('{card} is in your next deck', { card: nameOf(stage.kept) }) : t('KEEP ONE FOR NEXT TIME')}</h3>
          <Offer ids={stage.offer} kept={stage.kept} onTake={(id) => desk.do({ do: 'take', id })} />
          <p className={styles.fact}>{t('You can carry {n} at most. A fourth pushes out the oldest, and beating the sun gives them all back.', { n: KEEPSAKES })}</p>
        </>
      )}
      <div className={styles.row}>
        <button type="button" className={styles.go} onClick={desk.newRun}>
          {t('NEW RUN')}
        </button>
        <button type="button" className={styles.quiet} onClick={desk.toCover}>
          {t('Back to the cover')}
        </button>
      </div>
    </Sheet>
  )
}
