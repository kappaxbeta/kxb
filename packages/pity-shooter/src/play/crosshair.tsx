'use client'

import type { WeaponKind } from '../rules'
import { THINGS } from '../scene'
import styles from './hud.module.css'
import type { Sting, Tick } from './news'

/**
 * The very middle of the screen: where the shot goes, whether it landed, and
 * which way the one that just hit you came from.
 *
 * Each gun has its own mark, and each is roughly the size of its spread, so
 * the mark itself says how close you need to be.
 */

function Mark({ holding }: { holding: WeaponKind }) {
  if (holding === 'scatter') return <span className={styles.ring} style={{ width: 74, height: 74, borderStyle: 'dashed' }} />
  if (holding === 'lobber') {
    return (
      <>
        <span className={styles.ring} style={{ width: 26, height: 26 }} />
        {[14, 24, 34].map((down, index) => (
          <span key={down} className={styles.arm} style={{ left: -7 + index * 2, top: down, width: 14 - index * 4, height: 2 }} />
        ))}
      </>
    )
  }
  const gap = holding === 'rail' ? 14 : 6
  const long = holding === 'rail' ? 14 : 8
  return (
    <>
      <span className={styles.arm} style={{ left: gap, top: -1, width: long, height: 2 }} />
      <span className={styles.arm} style={{ left: -gap - long, top: -1, width: long, height: 2 }} />
      <span className={styles.arm} style={{ left: -1, top: gap, width: 2, height: long }} />
      {holding === 'blaster' && <span className={styles.arm} style={{ left: -1, top: -gap - long, width: 2, height: long }} />}
    </>
  )
}

export function Crosshair({ holding, tick, stings }: { holding: WeaponKind; tick: Tick | null; stings: readonly Sting[] }) {
  return (
    <>
      <div className={styles.cross}>
        <span className={styles.dot} />
        <Mark holding={holding} />
        {tick && (
          <span
            key={tick.id}
            className={`${styles.tick} ${tick.kill ? styles.kill : ''}`}
            style={{ color: tick.kill ? '#ff3355' : tick.head ? THINGS.overdrive : '#ffffff' }}
          >
            <i />
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
      {stings.map((sting) => (
        <span
          key={sting.id}
          className={styles.sting}
          style={{ transform: `translate(-50%, -50%) rotate(${sting.angle}rad)` }}
        />
      ))}
    </>
  )
}
