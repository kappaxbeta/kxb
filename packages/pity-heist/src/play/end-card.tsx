import { LOOT } from '../night'
import type { Crew } from './crew'
import styles from './end-card.module.css'
import { inOrder, JobChip } from './job-chip'
import { verdict } from './lines'
import type { View } from './view'

/** How it went: what is in the van, who carried it, and who had how many biscuits. */
export function EndCard({ view, crew }: { view: View; crew: Crew }) {
  const { title, line } = verdict({ ending: view.ending, biscuits: view.biscuits, bank: view.bank }, view.won, view.everybodyOut)
  const out = view.bags.filter((bag) => bag.out)
  return (
    <div className={`${styles.veil} font-pixel`} data-ended={view.won ? 'won' : 'lost'}>
      <section className={styles.card} aria-label="How it went">
        <h2>{title}</h2>
        <p>{line}</p>
        <p className={styles.sum} data-won={view.won || undefined}>
          LOOT {view.bank}/{view.need}
          <span>
            {view.biscuits} {view.biscuits === 1 ? 'BISCUIT' : 'BISCUITS'}
          </span>
        </p>
        {out.length > 0 && <p className={styles.haul}>In the van: {out.map((bag) => LOOT[bag.kind].name).join(', ')}.</p>}
        <table>
          <thead>
            <tr>
              <th scope="col">THIEF</th>
              <th scope="col">JOB</th>
              <th scope="col">CARRIED</th>
              <th scope="col">BISCUITS</th>
            </tr>
          </thead>
          <tbody>
            {view.people.map((one) => (
              <tr key={one.id} data-me={one.me || undefined}>
                <th scope="row">{one.me ? 'YOU' : one.name}</th>
                <td>
                  {inOrder(one.jobs).map((job) => (
                    <JobChip key={job} job={job} small />
                  ))}
                </td>
                <td>{one.hauled}</td>
                <td>{one.biscuits}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {view.jobs && (
          <button type="button" disabled={!view.enough} onClick={() => crew.start()}>
            {view.enough ? 'ANOTHER NIGHT' : 'WAITING FOR ONE MORE'}
          </button>
        )}
      </section>
    </div>
  )
}
