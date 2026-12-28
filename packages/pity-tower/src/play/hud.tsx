import { useEffect, useRef, useState } from 'react'
import { t } from '../german'
import { portraits, type Portraits } from '../scene'
import { LIGHTS } from '../sim'
import type { Desk, Desktop } from './desk'
import { EndCard } from './end-card'
import styles from './hud.module.css'
import { MenuPane } from './menu-pane'
import { hintFor } from './talk'
import { TowerCard } from './tower-card'
import { Tray } from './tray'

/** Everything on the glass while a night is on: a video recorder's clock, the lights, and the tray. */
export function Hud({ desk, desktop }: { desk: Desk; desktop: Desktop }) {
  const { view, said, no, tool, aiming, touch } = desktop
  const top = useRef<HTMLDivElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const [faces, setFaces] = useState<Portraits | null>(null)

  useEffect(() => {
    // After the first frame, so that the board is there before its buttons have faces.
    const soon = window.setTimeout(() => setFaces(portraits()), 60)
    return () => window.clearTimeout(soon)
  }, [])

  useEffect(() => {
    const [above, below] = [top.current, bottom.current]
    const all = above?.parentElement
    if (!above || !below || !all) return
    // The board is fitted between the bars, whatever size they have turned out.
    const measure = () => {
      const { clientHeight, clientWidth } = all
      const side = clientWidth > 760 ? 12 / clientWidth : 0
      desk.theatre?.eye.give({ top: (above.offsetHeight + 4) / clientHeight, bottom: (below.offsetHeight + 4) / clientHeight, left: side, right: side })
    }
    const watch = new ResizeObserver(measure)
    for (const one of [all, above, below]) watch.observe(one)
    return () => watch.disconnect()
  }, [desk])

  if (!view) return null
  const over = view.winner !== null
  const hint = over ? null : hintFor({ side: view.side, seconds: view.seconds, built: view.tally.built, sent: view.tally.sent, upgraded: view.upgraded, ready: view.trick <= 0 && view.crowd > 2, tool: tool !== null, aiming, chosen: view.chosen !== null, touch })
  return (
    <div className={`${styles.hud} font-pixel`} data-hud>
      <div ref={top} className={styles.top}>
        <div className={styles.tape}>
          <span className={styles.play}>{view.paused ? t('❚❚ PAUSE') : view.speed === 2 ? t('▶▶ FAST') : t('▶ PLAY')}</span>
          <time>{view.clock}</time>
        </div>
        <div className={styles.house} role="img" aria-label={t('{n} of {m} lights on', { n: view.lights, m: LIGHTS })} data-low={view.lights <= 6}>
          <span className={styles.panes} aria-hidden="true">
            {Array.from({ length: LIGHTS }, (_, index) => (
              <i key={index} data-on={index < view.lights} />
            ))}
          </span>
          <b>{view.lights}</b>
        </div>
        <button type="button" className={styles.menu} aria-label={t('Menu')} onClick={() => desk.openWindow('menu')}>
          <svg viewBox="0 0 16 12" aria-hidden="true">
            <path d="M0 1h16M0 6h16M0 11h16" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        <span className={styles.night} style={{ '--dawn': view.dawn } as React.CSSProperties} aria-hidden="true" />
      </div>

      <div className={styles.middle}>
        {said && (
          <p key={said.key} className={styles.said} data-kind={said.kind} role="status">
            {said.text}
            {said.small && <small>{said.small}</small>}
          </p>
        )}
        {view.calm > 0 && !said && (
          <p className={styles.said} data-kind="hour">
            {view.calm}
            <small>{view.side === 1 ? t('until the gates open. They can queue already') : t('until the gates open')}</small>
          </p>
        )}
      </div>

      <div ref={bottom} className={styles.bottom}>
        <p className={styles.hint} data-no={no !== null} role={no ? 'alert' : undefined} key={no?.key ?? 'hint'}>
          {no ? t.any(no.text) : (hint ?? '')}
        </p>
        {view.side !== null && <Tray desk={desk} desktop={desktop} view={view} faces={faces} />}
      </div>

      {view.chosen && !over && <TowerCard tower={view.chosen} desk={desk} />}
      {desktop.window && !over && <MenuPane desk={desk} desktop={desktop} view={view} />}
      {over && <EndCard desk={desk} desktop={desktop} view={view} />}
    </div>
  )
}
