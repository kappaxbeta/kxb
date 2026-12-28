import { useEffect, useRef } from 'react'
import { BEASTS, FLOORS, floorOf, LAST_ROOM, untilLate, type Run } from '../rules'
import { DeadCard } from './dead-card'
import type { Desk } from './desk'
import { Hearts } from './hearts'
import styles from './hud.module.css'
import { roomName } from './lines'
import { MenuPane } from './menu-pane'
import { OfferCard } from './offer-card'
import { OutCard } from './out-card'
import { Roster } from './roster'
import { ThingIcon } from './thing-icon'
import type { View } from './view'
import { t } from '../german'

/** Everything round the room. In a wide box it stands to the left and right of it, in a tall one above and below. */
export function Hud({ view, desk }: { view: View; desk: Desk }) {
  const { run, card, panel, title } = view
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => (root.current ? leaveRoom(root.current, desk) : undefined), [desk])
  const { at } = run.stage
  const busy = card || panel !== null
  return (
    <div ref={root} className={`${styles.hud} font-pixel`} data-hud data-latch="low" data-at={at}>
      <div className={styles.first} data-side="first" inert={busy}>
        <Hearts you={run.you} />
        <p className={styles.where}>
          <span className={styles.floor}>{t(FLOORS[floorOf(run.room)].name)}</span>
          <span>
            {roomName(run.room)} <small>{t('of {n}', { n: LAST_ROOM + 1 })}</small>
          </span>
        </p>
        <ul className={styles.things} aria-label={t('What you carry')}>
          {run.things.map((thing, index) => (
            <li key={index}>
              <ThingIcon thing={thing} className={styles.thing} />
            </li>
          ))}
        </ul>
        <button type="button" className={styles.menu} aria-label={t('Menu')} onClick={() => desk.turnTo('menu')}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2.4" />
          </svg>
        </button>
      </div>
      <div className={styles.second} data-side="second" inert={busy}>
        <p className={styles.line} role="status">
          <Line view={view} />
        </p>
        <Roster run={run} />
        <button type="button" className={styles.wait} disabled={at !== 'play'} onClick={desk.wait}>
          {t('WAIT')}
        </button>
      </div>

      {title !== null && !busy && (
        <p key={title} className={styles.title} role="status">
          <strong>{t(FLOORS[floorOf(title)].name)}</strong>
          <span>{t(FLOORS[floorOf(title)].sub)}</span>
        </p>
      )}
      {card && !panel && at === 'offer' && <OfferCard things={run.stage.at === 'offer' ? run.stage.things : []} run={run} desk={desk} />}
      {card && !panel && at === 'dead' && <DeadCard view={view} desk={desk} />}
      {card && !panel && at === 'out' && <OutCard view={view} desk={desk} />}
      {panel && <MenuPane view={view} desk={desk} />}
    </div>
  )
}

/** The one line of words: whoever you are looking at, or whatever is worth knowing now. */
function Line({ view }: { view: View }) {
  const { look, run } = view
  if (look) {
    const { name, does } = BEASTS[look.kind]
    return (
      <>
        <b>{t.any(name)}</b> {t.any(does)}
      </>
    )
  }
  if (run.stage.at !== 'play') return null
  const soon = untilLate(run)
  if (soon <= 5) return <b>{soon === 1 ? t('Somebody else is coming in next turn') : t('Somebody else is coming in in {n} turns', { n: soon })}</b>
  return hint(run)
}

function hint(run: Run): string {
  if (run.no > 2 || run.room > 1) return ''
  if (run.room === 0 && run.here < 3) return t('Swipe, tap or use the arrows. Walk into somebody to hit them.')
  if (run.room === 0) return t('Red tiles hurt whoever stands there at the end of your turn. Them too.')
  return t('Arrows on the floor show where they go next.')
}

/** Measures what the two sides cover, so that ../scene can put the room in what is left. */
function leaveRoom(root: HTMLElement, desk: Desk): () => void {
  const measure = () => {
    const { clientWidth: wide, clientHeight: high } = root
    if (!wide || !high) return
    const [first, second] = ['first', 'second'].map((side) => root.querySelector<HTMLElement>(`[data-side="${side}"]`))
    if (!first || !second) return
    const gap = 6
    if (first.offsetWidth > wide * 0.6) desk.give({ top: (first.offsetTop + first.offsetHeight + gap) / high, bottom: (high - second.offsetTop + gap) / high, left: 0.01, right: 0.01 })
    else desk.give({ top: 0.015, bottom: 0.02, left: (first.offsetLeft + first.offsetWidth + gap) / wide, right: (wide - second.offsetLeft + gap) / wide })
  }
  const watch = new ResizeObserver(measure)
  watch.observe(root)
  for (const side of root.querySelectorAll('[data-side]')) watch.observe(side)
  measure()
  return () => watch.disconnect()
}
