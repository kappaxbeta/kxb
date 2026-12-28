import { useCallback } from 'react'
import { flagOf } from '../scene'
import { t } from '../german'
import type { Desk } from './desk'
import styles from './hud.module.css'
import type { View } from './view'

/** The planets' names, which the scene keeps under the planets. */
export function Names({ view, desk }: { view: View; desk: Desk }) {
  return (
    <div className={styles.names} aria-hidden="true">
      {view.planets.map((one) => (
        <Name key={one.id} desk={desk} id={one.id} x={one.x} y={one.y}>
          <b style={{ color: flagOf(one.owner) }}>{one.name}</b>
          <small>{one.trouble ? t('UNDER ATTACK') : one.mine ? t('yours') : one.ownerName}</small>
        </Name>
      ))}
    </div>
  )
}

function Name({ desk, id, x, y, children }: { desk: Desk; id: number; x: number; y: number; children: React.ReactNode }) {
  const hang = useCallback(
    (element: HTMLSpanElement | null) => {
      const labels = desk.theatre?.labels
      if (element) labels?.set(`planet${id}`, { element, x, y: -1, z: y + 4.4, tab: 'galaxy' })
      else labels?.delete(`planet${id}`)
    },
    [desk, id, x, y],
  )
  return <span ref={hang}>{children}</span>
}
