import { t } from '../german'
import type { Desk } from './desk'
import styles from './hud.module.css'
import type { View } from './view'

/** Whatever was tapped on the map: a planet to visit or invade, or a rock to eat. */
export function GalaxyCard({ view, desk }: { view: View; desk: Desk }) {
  return view.rock ? <RockCard view={view} desk={desk} /> : <PlanetCard view={view} desk={desk} />
}

function PlanetCard({ view, desk }: { view: View; desk: Desk }) {
  const { here } = view
  const line = view.planets.find((one) => one.id === here.id)
  const base = view.planets.find((one) => one.mine && one.ships > 0) ?? view.planets.find((one) => one.mine)
  return (
    <>
      <p className={styles.figures}>
        <span>{here.ownerName}</span>
        <span>{t('citadel level {n}', { n: here.level })}</span>
      </p>
      <p className={styles.note}>
        {here.trait}. {here.traitDoes}.
      </p>
      {!here.mine && (
        <p className={styles.note}>
          {t(here.enemies === 1 ? '{n} soldier on the ground' : '{n} soldiers on the ground', { n: here.enemies })}, {t(here.enemyShips === 1 ? '{n} ship in the sky' : '{n} ships in the sky', { n: here.enemyShips })}.
        </p>
      )}
      <div className={styles.pair}>
        <button type="button" className={styles.plain} onClick={() => desk.visit(here.id, 'surface')}>
          {here.mine ? t('GO THERE') : t('LOOK')}
        </button>
        <button type="button" className={styles.plain} onClick={() => desk.visit(here.id, 'orbit')}>
          {t('ORBIT')}
        </button>
      </div>
      {here.mine || line?.ships ? (
        <button type="button" className={styles.main} onClick={() => desk.set({ panel: 'fleet', target: null })}>
          {t('SEND SHIPS FROM HERE')}
        </button>
      ) : (
        base && (
          <button type="button" className={styles.main} onClick={() => desk.set({ planet: base.id, panel: 'fleet', target: here.id, rock: null })}>
            {t('SEND A FLEET FROM {planet}', { planet: base.name.toUpperCase() })}
          </button>
        )
      )}
    </>
  )
}

function RockCard({ view, desk }: { view: View; desk: Desk }) {
  const rock = view.rock!
  const { from } = rock
  const miners = from?.miners.length ?? 0
  return (
    <>
      <p className={styles.figures}>
        <span>
          <b>{rock.left}</b> {t('{good} left', { good: t(rock.good) })}
        </span>
        {from && (
          <span>
            {t('{n}s from {planet}', { n: from.secs, planet: from.name })}
          </span>
        )}
      </p>
      <progress className={styles.wide} value={rock.left} max={rock.full} aria-label={t('{good} left', { good: t(rock.good) })} />
      {rock.digs.map((one) => (
        <div key={one.id} className={styles.line}>
          <span>
            {t(one.ships === 1 ? '{n} miner' : '{n} miners', { n: one.ships })} {{ out: t('on the way'), dig: t('drilling'), back: t('coming home') }[one.phase]}, {one.secs}s
          </span>
          <button type="button" className={styles.small} disabled={one.last} onClick={() => desk.order({ do: 'recall', dig: one.id })}>
            {one.last ? t('LAST TRIP') : t('CALL BACK')}
          </button>
        </div>
      ))}
      {from && miners > 0 ? (
        <div className={styles.pair}>
          <button type="button" className={styles.main} onClick={() => desk.order({ do: 'mine', planet: from.id, rock: rock.id, ships: from.miners.slice(0, 1) })}>
            {t('SEND A MINER')}
          </button>
          {miners > 1 && (
            <button type="button" className={styles.main} onClick={() => desk.order({ do: 'mine', planet: from.id, rock: rock.id, ships: from.miners })}>
              {t('SEND ALL {n}', { n: miners })}
            </button>
          )}
        </div>
      ) : (
        <>
          <p className={styles.note}>{t('No miner is free. They fly there, drill, fly home and do it again until the rock is gone.')}</p>
          {from && (
            <button type="button" className={styles.plain} onClick={() => desk.set({ planet: from.id, panel: 'fleet', rock: null })}>
              {t('TO THE SHIPYARD')}
            </button>
          )}
        </>
      )}
    </>
  )
}
