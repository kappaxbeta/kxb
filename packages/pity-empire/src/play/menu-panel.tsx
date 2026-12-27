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
              {one.id === view.me && ' (you)'}
            </span>
            <small>{!one.alive ? 'out of the war' : `${one.planets} ${one.planets === 1 ? 'planet' : 'planets'}${one.away ? ' · away, the computer plays' : ''}`}</small>
          </li>
        ))}
      </ul>
      {view.online && <p className={styles.note}>{view.friends.length > 0 ? `${view.friends.join(', ')} is here.` : 'The other player is not here. The computer keeps their chair warm.'}</p>}
      <button type="button" className={styles.main} onClick={() => desk.set({ panel: 'saves' })}>
        SAVE · LOAD · SHARE
      </button>
      <button type="button" className={styles.plain} onClick={() => desk.toggleSound()}>
        SOUND {desktop.loud ? 'ON' : 'OFF'}
      </button>
      <button type="button" className={styles.plain} aria-pressed={desktop.keepTool} onClick={() => desk.toggleKeepTool()}>
        KEEP BUILDING UNTIL DONE: {desktop.keepTool ? 'ON' : 'OFF'}
      </button>
      <details className={styles.help}>
        <summary>How to get about</summary>
        <p>Drag to move, pinch or scroll to zoom. Turn two fingers to turn the view, or right-drag, or Q and E. Tap a building to see inside.</p>
        <p>Tap a soldier, a kind, ALL, or draw a FRAME (shift-drag with a mouse). Then tap where to go. Two taps on a soldier take everybody of that kind.</p>
        <p>To take a planet: ships and a dropship with troops, clear the sky, land on a side, break the citadel.</p>
        <p>1, 2 and 3 switch between city, orbit and galaxy. B builds, G gathers everybody, space pauses, Escape puts things down.</p>
      </details>
      <button type="button" className={styles.plain} onClick={() => void desk.leave()}>
        SAVE AND LEAVE
      </button>
    </>
  )
}
