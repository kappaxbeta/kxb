import { useEffect, useRef } from 'react'
import { t } from '../german'
import type { Desk } from './desk'
import styles from './hud.module.css'
import { hintFor, leaning, tilts } from './lines'
import { MenuPane } from './menu-pane'
import { SolvedCard } from './solved-card'
import type { View } from './view'

/** Everything round the room. In a wide box it stands to the left and right of it, in a tall one above and below. */
export function Hud({ view, desk }: { view: View; desk: Desk }) {
  const { room, turns, solved, card, panel, held } = view
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => (root.current ? leaveRoom(root.current, desk) : undefined), [desk])
  const still = turns === 0 || solved
  return (
    <div ref={root} className={`${styles.hud} font-pixel`} data-hud data-latch="low" data-solved={solved || undefined}>
      <div className={styles.first} data-side="first" inert={card || panel !== null}>
        <p className={styles.where}>
          <span className={styles.no}>{t('PUZZLE {no}', { no: room.no })}</span>
          <span>{turns > 0 ? tilts(turns) : t('takes {n}', { n: room.par })}</span>
        </p>
        <Together held={held} all={room.start.length} />
        <button type="button" className={styles.menu} aria-label={t('Menu')} onClick={() => desk.turnTo('menu')}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2.4" />
          </svg>
        </button>
      </div>
      <div className={styles.second} data-side="second" inert={card || panel !== null}>
        <p className={styles.line} role="status">
          <Line view={view} />
        </p>
        <div className={styles.tools}>
          <button type="button" disabled={still} onClick={desk.undo}>
            {t('UNDO')}
          </button>
          <button type="button" disabled={still} onClick={desk.restart}>
            {t('RESTART')}
          </button>
          <button type="button" className={styles.pity} disabled={solved} onClick={desk.ask}>
            {t('PITY')}
          </button>
        </div>
      </div>
      {card && !panel && <SolvedCard view={view} desk={desk} />}
      {panel && <MenuPane view={view} desk={desk} />}
    </div>
  )
}

/** A heart for each of them: full once they have hold of somebody. */
function Together({ held, all }: { held: number; all: number }) {
  return (
    <p className={styles.hearts} role="img" aria-label={t('{n} of {all} are not alone', { n: held, all })}>
      {Array.from({ length: all }, (_, index) => (
        <svg key={index} viewBox="0 0 16 14" data-full={index < held || undefined}>
          <path d="M4 1h2v1h1v1h2V2h1V1h2v1h1v1h1v3h-1v1h-1v1h-1v1h-1v1h-1v1H8v1H7v-1H6v-1H5V9H4V8H3V7H2V6H1V3h1V2h2z" />
        </svg>
      ))}
    </p>
  )
}

/** The one line of words: what came of asking, what just happened, or what is new in this room. */
function Line({ view }: { view: View }) {
  const { advice, news, room, solved } = view
  if (solved) return null
  if (advice && 'lean' in advice) return <b>{leaning(advice.lean)}</b>
  if (advice) return <b>{advice.back === 1 ? t('No way out from here. Take back one.') : t('No way out from here. Take back {n}.', { n: advice.back })}</b>
  return news ?? hintFor(room)
}

/** Measures what the two sides cover, so that ../scene can put the room in what is left. */
function leaveRoom(root: HTMLElement, desk: Desk): () => void {
  const measure = () => {
    const { clientWidth: wide, clientHeight: high } = root
    if (!wide || !high) return
    const [first, second] = ['first', 'second'].map((side) => root.querySelector<HTMLElement>(`[data-side="${side}"]`))
    if (!first || !second) return
    const gap = 6
    if (first.offsetWidth > wide * 0.6) desk.give({ top: (first.offsetTop + first.offsetHeight + gap) / high, bottom: (high - second.offsetTop + gap) / high, left: 0.015, right: 0.015 })
    else desk.give({ top: 0.03, bottom: 0.03, left: (first.offsetLeft + first.offsetWidth + gap) / wide, right: (wide - second.offsetLeft + gap) / wide })
  }
  const watch = new ResizeObserver(measure)
  watch.observe(root)
  for (const side of root.querySelectorAll('[data-side]')) watch.observe(side)
  measure()
  return () => watch.disconnect()
}
