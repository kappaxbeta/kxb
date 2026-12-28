import { t } from '../german'
import { CrewStepper } from './crew-stepper'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { PriceTag } from './price-tag'
import type { View } from './view'

/** One building: what it does, who works there, and what it could become. */
export function BuildingCard({ view, desk }: { view: View; desk: Desk }) {
  const one = view.building
  if (!one) return null
  const planet = view.here.id
  return (
    <>
      <p className={styles.figures}>
        <span>{t('level {n}', { n: one.level })}</span>
        <span>
          <b>{one.hp}</b> {t('of {n}', { n: one.full })}
        </span>
        {one.work > 0 && <span>{t('ready in {n}s', { n: one.work })}</span>}
      </p>
      <p className={styles.note}>{one.does}</p>
      {one.makes && <p className={styles.makes}>{one.makes}</p>}
      {one.mine && one.streetMatters && <p className={styles.note}>{one.street ? t('Joined to the citadel by a street.') : t('No street to the citadel yet.')}</p>}
      {one.mine && one.jobs > 0 && (
        <div className={styles.line}>
          <span>{t('People at work')}</span>
          <CrewStepper desk={desk} planet={planet} id={one.id} name={one.name} staff={one.staff} jobs={one.jobs} crew={one.crew} />
        </div>
      )}
      {one.mine && one.next && (
        <button type="button" className={styles.main} disabled={one.next.why !== null} onClick={() => desk.order({ do: 'upgrade', planet, id: one.id })}>
          {one.next.name === one.name ? t('UPGRADE TO LEVEL {n}', { n: one.level + 1 }) : t('UPGRADE TO {name}', { name: one.next.name.toUpperCase() })}
          <PriceTag cost={one.next.cost} />
          {one.next.why && <small>{one.next.why}</small>}
        </button>
      )}
      {one.mine && (one.kind === 'barracks' || one.kind === 'yard') && (
        <button type="button" className={styles.plain} onClick={() => desk.set({ panel: one.kind === 'yard' ? 'fleet' : 'army', building: null })}>
          {one.kind === 'yard' ? t('BUILD SHIPS') : t('TRAIN TROOPS')}
        </button>
      )}
      {one.mine && one.raze && (
        <button
          type="button"
          className={styles.plain}
          onClick={() => {
            if (desk.order({ do: 'raze', planet, id: one.id })) desk.set({ building: null })
          }}
        >
          {t('TEAR IT DOWN, HALF BACK')}
        </button>
      )}
    </>
  )
}
