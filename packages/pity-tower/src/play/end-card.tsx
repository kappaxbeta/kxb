import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'
import { Pane } from './pane'
import type { View } from './view'

/** How it went, and the other chair. */
export function EndCard({ desk, desktop, view }: { desk: Desk; desktop: Desktop; view: View }) {
  const { tally, winner, side, gaveUp } = view
  const held = winner === 0
  const mine = side !== null && side === winner
  const title = gaveUp ? 'EARLY NIGHT' : held ? 'GOOD MORNING' : 'LIGHTS OUT'
  const mineTitle = gaveUp ? 'THEY GAVE UP' : held ? 'YOU KEPT IT ON' : 'YOU TURNED IT OFF'
  const line = gaveUp ? (mine ? 'You win. Do send them something.' : 'Somebody went home early. No hard feelings.') : held ? (side === 1 ? `The tower still has ${view.lights} on. Your guests had a lovely time.` : `You kept ${view.lights} of 20 lights on.`) : mine ? `Dark by ${view.clock}. They are very sorry about it.` : `It went dark at ${view.clock}. Everybody signed a card.`
  const stats: [string, number][] = [
    ['Guests sent', tally.sent],
    ['Sent home', tally.fallen],
    ['Got through', tally.through],
    ['Towers built', tally.built],
  ]
  const wait = desktop.starting
  return (
    <Pane title={held && !gaveUp ? 'SUNRISE.EXE' : 'NIGHT.EXE HAS STOPPED'} label="The end of the night" className={styles.end}>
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
              {wait ? 'ONE MOMENT' : 'AGAIN'}
            </button>
            <button type="button" disabled={wait} onClick={() => desk.start({ side: side === 0 ? 1 : 0 })}>
              SWAP SIDES
            </button>
          </>
        )}
        <button type="button" onClick={() => desk.toCover()}>
          COVER
        </button>
      </div>
    </Pane>
  )
}
