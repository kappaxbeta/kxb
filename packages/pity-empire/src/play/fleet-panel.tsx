import { useState } from 'react'
import { t } from '../german'
import { SEATS, TROOP_KINDS, TROOPS, type ShipKind, type TroopKind } from '../sim'
import { flagOf } from '../scene'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { Recruits } from './recruits'
import type { View } from './view'

/** Ships: building them, and sending some of them, with somebody aboard, to somebody else's planet. */
export function FleetPanel({ view, desk }: { view: View; desk: Desk }) {
  const [building, setBuilding] = useState(!view.here.ships.some((one) => one.own > 0))
  return (
    <>
      <div className={styles.drawers} role="group" aria-label={t('Fleet')}>
        <button type="button" aria-pressed={!building} onClick={() => setBuilding(false)}>
          {t('SEND')}
        </button>
        <button type="button" aria-pressed={building} onClick={() => setBuilding(true)}>
          {t('SHIPYARD')}
        </button>
      </div>
      {building ? view.here.mine ? <Recruits view={view} desk={desk} which="yard" /> : <p className={styles.note}>{t('No shipyard of yours here.')}</p> : <Sending key={view.here.id} view={view} desk={desk} />}
    </>
  )
}

function Sending({ view, desk }: { view: View; desk: Desk }) {
  const { here, fleet } = view
  const own = here.ships.filter((one) => one.own > 0)
  const troops = here.mine ? here.troops.filter((one) => one.own > 0) : []
  const [ships, setShips] = useState<Partial<Record<ShipKind, number>>>({})
  const [crew, setCrew] = useState<Partial<Record<TroopKind, number>>>({})
  // Counts are kept as they were asked for and read as they can be: ships are lost while somebody is choosing.
  const taking = (kind: ShipKind) => Math.min(ships[kind] ?? 0, own.find((one) => one.kind === kind)?.own ?? 0)
  const boarding = (kind: TroopKind) => Math.min(crew[kind] ?? 0, troops.find((one) => one.kind === kind)?.own ?? 0)
  const seats = Math.min(fleet.seats, taking('dropship') * SEATS)
  const load = TROOP_KINDS.reduce((sum, kind) => sum + boarding(kind) * TROOPS[kind].weight, 0)
  const count = own.reduce((sum, one) => sum + taking(one.kind as ShipKind), 0)
  if (own.length === 0) return <p className={styles.note}>{t('None of your ships are over {planet}. A shipyard builds them; miners fetch asteroids and dropships carry troops.', { planet: here.name })}</p>

  const everything = () => {
    const all: Partial<Record<ShipKind, number>> = {}
    for (const one of own) if (one.kind !== 'miner') all[one.kind as ShipKind] = one.own
    let room = Math.min(fleet.seats, (all.dropship ?? 0) * SEATS)
    const aboard: Partial<Record<TroopKind, number>> = {}
    for (const one of [...troops].reverse()) {
      const kind = one.kind as TroopKind
      aboard[kind] = Math.min(one.own, Math.floor(room / TROOPS[kind].weight))
      room -= aboard[kind]! * TROOPS[kind].weight
    }
    setShips(all)
    setCrew(aboard)
  }
  const go = () => {
    if (!fleet.target) return
    if (desk.order({ do: 'launch', from: here.id, to: fleet.target.id, ships: desk.shipsOf(ships), troops: crew })) {
      setShips({})
      setCrew({})
      desk.set({ target: null })
    }
  }
  return (
    <>
      <h3>{t('Which ships')}</h3>
      <ul className={styles.crews}>
        {own.map((one) => (
          <Count key={one.kind} name={one.name} most={one.own} now={taking(one.kind as ShipKind)} set={(value) => setShips({ ...ships, [one.kind]: value })} />
        ))}
      </ul>
      {troops.length > 0 && (
        <>
          <h3>
            {t('Who goes along')} <small data-low={load > seats || undefined}>{t('{n} of {seats} seats', { n: load, seats })}</small>
          </h3>
          {seats === 0 && <p className={styles.note}>{t('Take a dropship along and there are ten seats.')}</p>}
          <ul className={styles.crews}>
            {troops.map((one) => (
              <Count key={one.kind} name={one.name} most={one.own} now={boarding(one.kind as TroopKind)} set={(value) => setCrew({ ...crew, [one.kind]: value })} />
            ))}
          </ul>
        </>
      )}
      <button type="button" className={styles.plain} onClick={everything}>
        {t('EVERYBODY WHO FITS')}
      </button>
      <h3>{t('Where to')}</h3>
      <ul className={styles.targets}>
        {fleet.targets.map((one) => (
          <li key={one.id}>
            <button type="button" aria-pressed={view.ui.target === one.id} onClick={() => desk.set({ target: one.id })}>
              <i style={{ background: flagOf(one.owner) }} />
              <b>{one.name}</b>
              <small>
                {one.ownerName} · {one.secs}s
              </small>
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.go}>
        {fleet.target && !fleet.target.mine && (
          <p className={styles.note}>
            {t(fleet.target.sky > 0 ? '{planet}: {sky} ships in the sky, {guns} guns, a garrison worth {might}. Everybody you have here is worth {ours}.' : '{planet}: clear sky, {guns} guns, a garrison worth {might}. Everybody you have here is worth {ours}.', {
              planet: fleet.target.name, sky: fleet.target.sky, guns: fleet.target.towers, might: fleet.target.might, ours: fleet.ourMight,
            })}
          </p>
        )}
        <button type="button" className={styles.main} disabled={!fleet.target || count === 0 || load > seats} onClick={go}>
          {!fleet.target ? t('PICK A PLANET') : count === 0 ? t('PICK SOME SHIPS') : load > seats ? t('TOO FEW SEATS') : t('LAUNCH {n} TO {planet}', { n: count, planet: fleet.target.name.toUpperCase() })}
        </button>
      </div>
    </>
  )
}

function Count({ name, most, now, set }: { name: string; most: number; now: number; set: (value: number) => void }) {
  return (
    <li>
      <span>{name}</span>
      <span className={styles.stepper} role="group" aria-label={name}>
        <button type="button" aria-label={t('One fewer')} disabled={now <= 0} onClick={() => set(now - 1)}>
          −
        </button>
        <output aria-live="polite">
          <b>{now}</b>/{most}
        </output>
        <button type="button" aria-label={t('One more')} disabled={now >= most} onClick={() => set(now + 1)}>
          +
        </button>
        <button type="button" className={styles.auto} onClick={() => set(now === most ? 0 : most)}>
          {t('ALL')}
        </button>
      </span>
    </li>
  )
}
