import { GUEST_KINDS, GUESTS, TOWER_KINDS, TOWERS } from '../sim'
import type { Desk, Desktop } from './desk'
import styles from './hud.module.css'
import { Pane } from './pane'
import type { View } from './view'

/** The menu, and who everybody is. */
export function MenuPane({ desk, desktop, view }: { desk: Desk; desktop: Desktop; view: View }) {
  const close = () => desk.openWindow(null)
  const company = view.computers.every((one) => !one)
  if (desktop.window === 'help') {
    return (
      <Pane title="WHO IS WHO" onClose={close} className={styles.sheet}>
        <div className={styles.list}>
          <p>{view.side === 1 ? 'Put out every light in the tower before sunrise.' : 'Keep one light on until sunrise.'}</p>
          <dl className={styles.kinds}>
            {TOWER_KINDS.map((kind) => (
              <Line key={kind} name={TOWERS[kind].name} does={TOWERS[kind].does} />
            ))}
          </dl>
          <dl className={styles.kinds}>
            {GUEST_KINDS.map((kind) => (
              <Line key={kind} name={GUESTS[kind].name} does={GUESTS[kind].does} />
            ))}
          </dl>
          <div className={styles.deals}>
            <button type="button" className={styles.main} onClick={close}>
              GOT IT
            </button>
          </div>
        </div>
      </Pane>
    )
  }
  return (
    <Pane title="MENU" onClose={close} className={styles.sheet}>
      <div className={styles.list}>
        <p>
          {view.side === 0 ? 'You build' : `${view.names[0]} builds`}, {view.side === 1 ? 'you send' : `${view.names[1]} sends`}.
        </p>
        {company && <p className={styles.quiet}>The night goes on while this is open.</p>}
        <div className={styles.deals}>
          <button type="button" className={styles.main} onClick={close}>
            BACK TO IT
          </button>
          <button type="button" onClick={() => desk.openWindow('help')}>
            WHO IS WHO
          </button>
        </div>
        <div className={styles.deals}>
          <button type="button" aria-pressed={view.speed === 2} onClick={() => desk.speed()}>
            {view.speed === 2 ? 'NORMAL SPEED' : 'TWICE AS FAST'}
          </button>
          <button type="button" aria-pressed={!desktop.loud} onClick={() => desk.mute()}>
            {desktop.loud ? 'SOUND OFF' : 'SOUND ON'}
          </button>
          <button type="button" onClick={() => desk.giveUp()}>
            GIVE UP
          </button>
        </div>
      </div>
    </Pane>
  )
}

function Line({ name, does }: { name: string; does: string }) {
  return (
    <>
      <dt>{name}</dt>
      <dd>{does}</dd>
    </>
  )
}
