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
        <span>citadel level {here.level}</span>
      </p>
      <p className={styles.note}>
        {here.trait}. {here.traitDoes}.
      </p>
      {!here.mine && (
        <p className={styles.note}>
          {here.enemies} {here.enemies === 1 ? 'soldier' : 'soldiers'} on the ground, {here.enemyShips} {here.enemyShips === 1 ? 'ship' : 'ships'} in the sky.
        </p>
      )}
      <div className={styles.pair}>
        <button type="button" className={styles.plain} onClick={() => desk.visit(here.id, 'surface')}>
          {here.mine ? 'GO THERE' : 'LOOK'}
        </button>
        <button type="button" className={styles.plain} onClick={() => desk.visit(here.id, 'orbit')}>
          ORBIT
        </button>
      </div>
      {here.mine || line?.ships ? (
        <button type="button" className={styles.main} onClick={() => desk.set({ panel: 'fleet', target: null })}>
          SEND SHIPS FROM HERE
        </button>
      ) : (
        base && (
          <button type="button" className={styles.main} onClick={() => desk.set({ planet: base.id, panel: 'fleet', target: here.id, rock: null })}>
            SEND A FLEET FROM {base.name.toUpperCase()}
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
          <b>{rock.left}</b> {rock.good} left
        </span>
        {from && (
          <span>
            {from.secs}s from {from.name}
          </span>
        )}
      </p>
      <progress className={styles.wide} value={rock.left} max={rock.full} aria-label={`${rock.good} left`} />
      {rock.digs.map((one) => (
        <div key={one.id} className={styles.line}>
          <span>
            {one.ships} {one.ships === 1 ? 'miner' : 'miners'} {{ out: 'on the way', dig: 'drilling', back: 'coming home' }[one.phase]}, {one.secs}s
          </span>
          <button type="button" className={styles.small} disabled={one.last} onClick={() => desk.order({ do: 'recall', dig: one.id })}>
            {one.last ? 'LAST TRIP' : 'CALL BACK'}
          </button>
        </div>
      ))}
      {from && miners > 0 ? (
        <div className={styles.pair}>
          <button type="button" className={styles.main} onClick={() => desk.order({ do: 'mine', planet: from.id, rock: rock.id, ships: from.miners.slice(0, 1) })}>
            SEND A MINER
          </button>
          {miners > 1 && (
            <button type="button" className={styles.main} onClick={() => desk.order({ do: 'mine', planet: from.id, rock: rock.id, ships: from.miners })}>
              SEND ALL {miners}
            </button>
          )}
        </div>
      ) : (
        <>
          <p className={styles.note}>No miner is free. They fly there, drill, fly home and do it again until the rock is gone.</p>
          {from && (
            <button type="button" className={styles.plain} onClick={() => desk.set({ planet: from.id, panel: 'fleet', rock: null })}>
              TO THE SHIPYARD
            </button>
          )}
        </>
      )}
    </>
  )
}
