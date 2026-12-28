import { t } from '../german'
import type { ForceKind } from '../sim'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { PriceTag } from './price-tag'
import type { View } from './view'

/** A queue and the things that can join it: soldiers in the barracks, ships in the yard. */
export function Recruits({ view, desk, which }: { view: View; desk: Desk; which: 'recruits' | 'yard' }) {
  const { here } = view
  const queue: { kind: ForceKind; name: string; amount: number }[] = which === 'yard' ? here.dock : here.drill
  const done = which === 'yard' ? here.docked : here.drilled
  const train = (kind: ForceKind, count: number) => desk.order({ do: 'train', planet: here.id, kind, count })
  return (
    <>
      <p className={styles.figures}>
        <span>
          {t('under arms')} <b data-low={view.muster >= view.limit || undefined}>{view.muster}</b> {t('of {n}', { n: view.limit })}
        </span>
      </p>
      {queue.length > 0 && (
        <ul className={styles.queue} aria-label={t('Being trained')}>
          {queue.map((one, index) => (
            <li key={one.kind}>
              <button type="button" title={t('Take one out again')} onClick={() => desk.order({ do: 'cancel', planet: here.id, kind: one.kind })}>
                {one.amount} {one.name} ✕
              </button>
              {index === 0 && <progress value={done} max={1} aria-label={t('The first of them')} />}
            </li>
          ))}
        </ul>
      )}
      <ul className={styles.list}>
        {here[which].map((one) => (
          <li key={one.kind} className={styles.recruit}>
            <button type="button" className={styles.item} disabled={one.why !== null} data-poor={!one.can || undefined} onClick={() => train(one.kind, 1)}>
              <span className={styles.itemHead}>
                <b>{one.name}</b>
                {one.weight > 1 && <small>{t('counts as {n}', { n: one.weight })}</small>}
              </span>
              <span className={styles.does}>{one.why ?? one.does}</span>
              <PriceTag cost={one.cost} />
            </button>
            <button type="button" className={styles.five} disabled={one.why !== null || !one.can} aria-label={t('Five {name}s', { name: one.name })} onClick={() => train(one.kind, 5)}>
              ×5
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
