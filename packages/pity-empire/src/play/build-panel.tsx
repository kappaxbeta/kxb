import { t } from '../german'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { PriceTag } from './price-tag'
import { DRAWERS, type Drawer } from './ui'
import type { View } from './view'

/** Everything that can be put up, five drawers of it. */
export function BuildPanel({ view, desk }: { view: View; desk: Desk }) {
  if (!view.here.mine) return <p className={styles.note}>{t('This planet is not yours to build on. Yet.')}</p>
  return (
    <>
      <div className={styles.drawers} role="group" aria-label={t('What sort of building')}>
        {(Object.keys(DRAWERS) as Drawer[]).map((drawer) => (
          <button key={drawer} type="button" aria-pressed={view.ui.drawer === drawer} onClick={() => desk.set({ drawer })}>
            {t(DRAWERS[drawer].name)}
          </button>
        ))}
      </div>
      <button type="button" className={styles.raze} aria-pressed={view.ui.tool === 'raze'} onClick={() => desk.take(view.ui.tool === 'raze' ? null : 'raze')}>
        {t('DEMOLISH')}
      </button>
      <ul className={styles.list}>
        {view.menu.map((one) => (
          <li key={one.kind}>
            <button type="button" className={styles.item} aria-pressed={view.ui.tool === one.kind} disabled={one.why !== null} data-poor={!one.can || undefined} onClick={() => desk.take(view.ui.tool === one.kind ? null : one.kind)}>
              <span className={styles.itemHead}>
                <b>{one.name}</b>
                {one.have > 0 && <small>{t('{n} here', { n: one.have })}</small>}
              </span>
              <span className={styles.does}>{one.why ?? one.does}</span>
              <PriceTag cost={one.cost} />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
