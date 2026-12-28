import { flagOf } from '../scene'
import { t } from '../german'
import type { Desk } from './desk'
import styles from './hud.module.css'
import type { View } from './view'

/** Where you are looking: which planet, and from how high up. */
const TABS = [
  ['surface', 'CITY'],
  ['orbit', 'ORBIT'],
  ['galaxy', 'GALAXY'],
] as const

export function PlaceBar({ view, desk }: { view: View; desk: Desk }) {
  const { here, ui } = view
  const own = view.planets.filter((one) => one.mine)
  const next = own[(own.findIndex((one) => one.id === ui.planet) + 1) % Math.max(1, own.length)]
  return (
    <div className={styles.place}>
      <button type="button" className={styles.planet} style={{ borderColor: flagOf(here.owner) }} disabled={!next || next.id === ui.planet} onClick={() => next && desk.visit(next.id, ui.tab)} title={t('Your next planet')}>
        <b>{here.name}</b>
        <small>
          {here.mine ? (
            <>
              {here.people}/{here.beds}
              <span className={styles.wideOnly}> {t('people')}</span> · {t('mood')} {here.mood}
            </>
          ) : (
            here.ownerName
          )}
          {own.length > 1 && here.mine && ' ›'}
        </small>
      </button>
      <div className={styles.tabs} role="group" aria-label={t('View')}>
        {TABS.map(([tab, name]) => (
          <button key={tab} type="button" aria-pressed={ui.tab === tab} onClick={() => desk.visit(ui.planet, tab)} data-alarm={(tab === 'orbit' && here.mine && here.enemyShips > 0) || (tab === 'surface' && here.mine && here.enemies > 0) || (tab === 'galaxy' && view.planets.some((one) => one.trouble && one.id !== ui.planet)) || undefined}>
            {t(name)}
          </button>
        ))}
      </div>
    </div>
  )
}
