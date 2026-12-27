import type { Tax } from '../sim'
import { CrewStepper } from './crew-stepper'
import type { Desk } from './desk'
import styles from './hud.module.css'
import type { View } from './view'

/** The people: what they pay, how they feel about it and where they work. */
export function PeoplePanel({ view, desk }: { view: View; desk: Desk }) {
  const { here } = view
  if (!here.mine) return <p className={styles.note}>These people answer to {here.ownerName}.</p>
  return (
    <>
      <p className={styles.figures}>
        <span>
          <b>{here.people}</b> of {here.beds} beds
        </span>
        <span>
          <b>{here.jobs}</b> jobs
        </span>
        <span>
          mood <b data-low={here.mood < 35 || undefined}>{here.mood}</b>
        </span>
      </p>
      <h3>Tax, everywhere</h3>
      <div className={styles.taxes} role="group" aria-label="Tax">
        {view.taxes.map((one, index) => (
          <button key={one.name} type="button" aria-pressed={view.tax === index} onClick={() => desk.order({ do: 'tax', tax: index as Tax })}>
            <b>{one.name}</b>
            <small>+{one.gold} gold/min</small>
            <small>mood {one.mood > 0 ? `+${one.mood}` : one.mood}</small>
          </button>
        ))}
      </div>
      <h3>Why they feel like that</h3>
      <ul className={styles.feelings}>
        {here.feelings.map((one) => (
          <li key={one.why} data-bad={one.by < 0 || undefined}>
            {one.why} <b>{one.by > 0 ? `+${one.by}` : one.by}</b>
          </li>
        ))}
      </ul>
      <h3>Who works where</h3>
      {here.crews.length === 0 && <p className={styles.note}>Nowhere to work yet. Everybody is standing about being decorative.</p>}
      <ul className={styles.crews}>
        {here.crews.map((one) => (
          <li key={one.id}>
            <button type="button" className={styles.link} onClick={() => desk.set({ building: one.id, panel: null, tab: 'surface' })}>
              {one.name}
              <small>{one.busy ? 'being built' : `level ${one.level}`}</small>
            </button>
            <CrewStepper desk={desk} planet={here.id} id={one.id} name={one.name} staff={one.staff} jobs={one.jobs} crew={one.crew} />
          </li>
        ))}
      </ul>
    </>
  )
}
