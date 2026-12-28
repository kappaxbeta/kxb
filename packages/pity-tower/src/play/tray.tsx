import { useEffect, useRef } from 'react'
import { t } from '../german'
import type { Portraits } from '../scene'
import { GUESTS, TOWERS, type GuestKind } from '../sim'
import type { Desk, Desktop } from './desk'
import styles from './tray.module.css'
import { comma, type View } from './view'

/** The bottom of the screen: what there is to spend, and everything it can be spent on. */
export function Tray({ desk, desktop, view, faces }: { desk: Desk; desktop: Desktop; view: View; faces: Portraits | null }) {
  const sends = view.side === 1
  return (
    <div className={styles.tray} data-side={sends ? 'send' : 'build'}>
      <div className={styles.purse}>
        <output className={styles.sum} aria-label={sends ? t('Hype') : t('Coins')}>
          <b>{view.purse}</b>
          <span>
            {sends ? t('HYPE') : t('COINS')} <i>+{comma(view.rate.toFixed(1))}</i>
          </span>
          {sends && <span className={styles.gauge} style={{ '--full': Math.min(1, view.purse / view.room) } as React.CSSProperties} aria-hidden="true" />}
        </output>
        {sends && (
          <div className={styles.gates} role="group" aria-label={t('Gate')}>
            {/* By colour: on an upright phone the board is turned, and there is no top gate. */}
            {(['BLUE', 'PINK'] as const).map((name, gate) => (
              <button key={name} type="button" data-gate={gate} aria-pressed={desktop.gate === gate} onClick={() => desk.toGate(gate as 0 | 1)}>
                {t(name)}
              </button>
            ))}
          </div>
        )}
        <button type="button" className={styles.trick} aria-pressed={desktop.aiming} disabled={view.trick > 0} onClick={() => desk.trick()} style={{ '--ready': 1 - view.trick / view.trickEvery } as React.CSSProperties}>
          <span>{sends ? t('GLITCH') : t('REWIND')}</span>
          <small>{view.trick > 0 ? view.trick : desktop.aiming ? t('WHERE?') : t('READY')}</small>
        </button>
      </div>
      <div className={styles.goods}>
        {sends
          ? view.guests.map(({ kind, cost, can, from }) => <GuestButton key={kind} desk={desk} kind={kind} cost={cost} can={can} from={from} face={faces?.[kind]} />)
          : view.towers.map(({ kind, cost, can }) => (
              <button key={kind} type="button" data-carry className={styles.good} data-poor={!can} aria-pressed={desktop.tool === kind} title={t.any(TOWERS[kind].does)} onPointerDown={() => desk.take(desktop.tool === kind ? null : kind)} onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && desk.take(kind)}>
                {faces && <img src={faces[kind]} alt="" draggable={false} />}
                <span>{t.any(TOWERS[kind].name)}</span>
                <b>{cost}</b>
              </button>
            ))}
      </div>
    </div>
  )
}

/** Sends one, and goes on sending for as long as it is held. */
function GuestButton({ desk, kind, cost, can, from, face }: { desk: Desk; kind: GuestKind; cost: number; can: boolean; from: number | null; face?: string }) {
  const timer = useRef(0)
  const stop = () => window.clearInterval(timer.current)
  useEffect(() => () => window.clearInterval(timer.current), [])
  const hold = () => {
    stop()
    if (!desk.send(kind)) return
    let waited = 0
    timer.current = window.setInterval(() => {
      waited += 1
      // A tap is one guest. Only a finger that stays down is a crowd.
      if (waited > 2 && !desk.send(kind)) stop()
    }, 130)
  }
  return (
    <button type="button" className={styles.good} data-poor={!can} data-asleep={from !== null} title={t.any(GUESTS[kind].does)} onPointerDown={hold} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && desk.send(kind)}>
      {face && <img src={face} alt="" draggable={false} />}
      <span>{t.any(GUESTS[kind].name)}</span>
      <b>{from === null ? cost : t('{n} AM', { n: from })}</b>
    </button>
  )
}
