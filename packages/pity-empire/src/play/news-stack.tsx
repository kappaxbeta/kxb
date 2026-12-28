import { t } from '../german'
import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'
import { Portrait } from './portrait'

/** What just happened, and whoever has something to say about it. */
export function NewsStack({ desktop, desk }: { desktop: Desktop; desk: Desk }) {
  const { toasts, line, view } = desktop
  const fleets = view.fleets.filter((one) => !one.mine)
  return (
    <div className={styles.news}>
      {fleets.map((one) => (
        <button key={one.id} type="button" className={styles.toast} data-tone="bad" onClick={() => desk.visit(one.toId, 'orbit')}>
          {t(one.ships === 1 ? '{who}: {n} ships reach {planet} in {secs}s|one' : '{who}: {n} ships reach {planet} in {secs}s', { who: one.by, n: one.ships, planet: one.to, secs: one.secs })}
        </button>
      ))}
      <div role="status" aria-live="polite">
        {toasts.map((one) => (
          <button key={one.id} type="button" className={styles.toast} data-tone={one.tone} disabled={one.planet === undefined} onClick={() => one.planet !== undefined && desk.visit(one.planet, one.space ? 'orbit' : 'surface')}>
            {one.text}
          </button>
        ))}
      </div>
      {line && (
        <button type="button" key={line.id} className={styles.talk} onClick={() => desk.hush(line.id)} aria-label={`${line.name}: ${line.text}`}>
          <Portrait who={line.who} />
          <span>
            <b>{line.name}</b>
            {line.text}
          </span>
        </button>
      )}
    </div>
  )
}
