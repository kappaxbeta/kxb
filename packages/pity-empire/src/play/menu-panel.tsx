import { t } from '../german'
import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'
import type { View } from './view'

/** The pause menu: who is still in it, how to get about, and the way out. */
export function MenuPanel({ view, desk, desktop }: { view: View; desk: Desk; desktop: Desktop }) {
  return (
    <>
      <ul className={styles.crews}>
        {view.empires.map((one) => (
          <li key={one.id}>
            <span>
              {one.name}
              {one.id === view.me && t(' (you)')}
            </span>
            <small>{!one.alive ? t('out of the war') : `${t(one.planets === 1 ? '{n} planet' : '{n} planets', { n: one.planets })}${one.away ? t(' · away, the computer plays') : ''}`}</small>
          </li>
        ))}
      </ul>
      {view.online && <p className={styles.note}>{view.friends.length > 0 ? t('{names} is here.', { names: view.friends.join(', ') }) : t('The other player is not here. The computer keeps their chair warm.')}</p>}
      <button type="button" className={styles.main} onClick={() => desk.set({ panel: 'saves' })}>
        {t('SAVE · LOAD · SHARE')}
      </button>
      <button type="button" className={styles.plain} onClick={() => desk.toggleSound()}>
        {desktop.loud ? t('SOUND ON') : t('SOUND OFF')}
      </button>
      <button type="button" className={styles.plain} aria-pressed={desktop.keepTool} onClick={() => desk.toggleKeepTool()}>
        {desktop.keepTool ? t('KEEP BUILDING UNTIL DONE: ON') : t('KEEP BUILDING UNTIL DONE: OFF')}
      </button>
      <details className={styles.help}>
        <summary>{t('How to get about')}</summary>
        <p>{t('Drag to move, pinch or scroll to zoom. Turn two fingers to turn the view, or right-drag, or Q and E. Tap a building to see inside.')}</p>
        <p>{t('Tap a soldier, a kind, ALL, or draw a FRAME (shift-drag with a mouse). Then tap where to go. Two taps on a soldier take everybody of that kind.')}</p>
        <p>{t('To take a planet: ships and a dropship with troops, clear the sky, land on a side, break the citadel.')}</p>
        <p>{t('1, 2 and 3 switch between city, orbit and galaxy. B builds, G gathers everybody, space pauses, Escape puts things down.')}</p>
      </details>
      <button type="button" className={styles.plain} onClick={() => void desk.leave()}>
        {t('SAVE AND LEAVE')}
      </button>
    </>
  )
}
