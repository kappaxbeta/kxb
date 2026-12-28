import { t } from '../german'
import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'
import { Pane } from './pane'
import type { View } from './view'

/** How it went, and the other chair. */
export function EndCard({ desk, desktop, view }: { desk: Desk; desktop: Desktop; view: View }) {
  const { tally, winner, side, gaveUp } = view
  const held = winner === 0
  const mine = side !== null && side === winner
  const title = gaveUp ? t('EARLY NIGHT') : held ? t('GOOD MORNING') : t('LIGHTS OUT')
  const mineTitle = gaveUp ? t('THEY GAVE UP') : held ? t('YOU KEPT IT ON') : t('YOU TURNED IT OFF')
  const line = gaveUp ? t(mine ? 'You win. Do send them something.' : 'Somebody went home early. No hard feelings.') : held ? t(side === 1 ? 'The tower still has {n} on. Your guests had a lovely time.' : 'You kept {n} of 20 lights on.', { n: view.lights }) : t(mine ? 'Dark by {time}. They are very sorry about it.' : 'It went dark at {time}. Everybody signed a card.', { time: view.clock })
  const stats: [string, number][] = [
    [t('Guests sent'), tally.sent],
    [t('Sent home'), tally.fallen],
    [t('Got through'), tally.through],
    [t('Towers built'), tally.built],
  ]
  const wait = desktop.starting
  return (
    <Pane title={held && !gaveUp ? t('SUNRISE.EXE') : t('NIGHT.EXE HAS STOPPED')} label={t('The end of the night')} className={styles.end}>
      <h3>{mine ? mineTitle : title}</h3>
      <p>{line}</p>
      <dl className={styles.tally}>
        {stats.map(([name, much]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{much}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.deals}>
        {side !== null && (
          <>
            <button type="button" className={styles.main} disabled={wait} onClick={() => desk.start({ side })}>
              {wait ? t('ONE MOMENT') : t('AGAIN')}
            </button>
            <button type="button" disabled={wait} onClick={() => desk.start({ side: side === 0 ? 1 : 0 })}>
              {t('SWAP SIDES')}
            </button>
          </>
        )}
        <button type="button" onClick={() => desk.toCover()}>
          {t('COVER')}
        </button>
      </div>
    </Pane>
  )
}
